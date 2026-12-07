/** Server-only E2B cloud computer. Each agent run lazily opens one isolated
 *  sandbox, reuses it for every run_code step (files and variables persist
 *  within the task) and kills it when the run ends. Model code never runs in
 *  the app process; without an E2B key every call fails closed. */
import { getProviderKey, isKeyFailure, markProviderKeyFailed } from "@/lib/keys/providerKey.server";
import { formatExecution, type ComputerLanguage } from "./execution";

const API = "https://api.e2b.app";
const TEMPLATE = "code-interpreter-v1";
/** Idle sandbox lifetime (seconds); the run kills it earlier when it finishes. */
const SANDBOX_TTL_S = 600;

type Sandbox = { id: string; token?: string; domain: string; key: string };

export type Computer = {
  run: (code: string, language?: ComputerLanguage, timeoutMs?: number) => Promise<{ ok: boolean; output: string }>;
  readFile: (path: string) => Promise<Uint8Array>;
  writeFile: (path: string, bytes: Uint8Array, mime?: string) => Promise<void>;
  prepareMedia: () => Promise<{ ok: boolean; output: string }>;
  prepareVideoStack: () => Promise<{ ok: boolean; output: string }>;
  close: () => Promise<void>;
};

async function openSandbox(key: string): Promise<Sandbox> {
  const res = await fetch(`${API}/sandboxes`, {
    method: "POST",
    headers: { "X-API-Key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ templateID: TEMPLATE, timeout: SANDBOX_TTL_S, secure: true, autoPause: true }),
  });
  if (!res.ok) {
    if (isKeyFailure(res.status)) {
      await markProviderKeyFailed("e2b", key, res.status);
      const next = await getProviderKey("e2b", [key]);
      if (next) return openSandbox(next);
    }
    throw new Error(`The cloud computer could not start (${res.status}).`);
  }
  const j: any = await res.json();
  if (!j?.sandboxID) throw new Error("The cloud computer did not return a session.");
  return { id: j.sandboxID, token: j.envdAccessToken || undefined, domain: j.domain || "e2b.app", key };
}

export type ThreadScope = { conversationId: string; userId: string };

/** Reattach this chat's paused sandbox (files survive between messages), else open a fresh one and remember it. */
async function openThreadSandbox(key: string, scope: ThreadScope): Promise<Sandbox> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: saved } = await db.from("agent_sandboxes" as never).select("sandbox_id,access_token,domain,user_id").eq("conversation_id", scope.conversationId).maybeSingle() as { data: { sandbox_id: string; access_token: string | null; domain: string; user_id: string } | null };
  if (saved && saved.user_id === scope.userId) {
    for (const action of ["connect", "resume"]) {
      const res = await fetch(`${API}/sandboxes/${saved.sandbox_id}/${action}`, { method: "POST", headers: { "X-API-Key": key, "Content-Type": "application/json" }, body: JSON.stringify({ timeout: SANDBOX_TTL_S }) }).catch(() => null);
      if (res && (res.ok || res.status === 409)) {
        const j: any = res.ok ? await res.json().catch(() => ({})) : {};
        return { id: saved.sandbox_id, token: j.envdAccessToken || saved.access_token || undefined, domain: j.domain || saved.domain, key };
      }
    }
  }
  const sb = await openSandbox(key);
  await db.from("agent_sandboxes" as never).upsert({ conversation_id: scope.conversationId, user_id: scope.userId, sandbox_id: sb.id, access_token: sb.token ?? null, domain: sb.domain } as never, { onConflict: "conversation_id" });
  return sb;
}

/** Creates a lazy computer session; nothing starts until the first run. With a thread scope the
 *  sandbox is paused (not killed) at the end so the chat's files are there next message. */
export function createComputer(scope?: ThreadScope): Computer {
  let box: Promise<Sandbox> | null = null;
  const open = (key: string) => (scope ? openThreadSandbox(key, scope) : openSandbox(key));
  const computer: Computer = {
    async run(code, language = "python", timeoutMs = 60_000) {
      const key = await getProviderKey("e2b");
      if (!key) return { ok: false, output: "The cloud computer is unavailable: no E2B key is configured." };
      box ??= open(key);
      let sb: Sandbox;
      try {
        sb = await box;
      } catch (e) {
        box = null;
        return { ok: false, output: e instanceof Error ? e.message : "The cloud computer could not start." };
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), Math.min(Math.max(timeoutMs, 1000), 300_000));
      try {
        const res = await fetch(`https://49999-${sb.id}.${sb.domain}/execute`, {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", ...(sb.token ? { "X-Access-Token": sb.token } : {}) },
          body: JSON.stringify({ code, language }),
        });
        if (!res.ok) return { ok: false, output: `The cloud computer refused the code (${res.status}).` };
        return formatExecution(await res.text());
      } catch (e: any) {
        if (ctrl.signal.aborted) return { ok: false, output: "The code took too long and was stopped. Make it smaller or faster." };
        return { ok: false, output: `The cloud computer failed: ${String(e?.message || e).slice(0, 200)}` };
      } finally {
        clearTimeout(timer);
      }
    },
    async prepareMedia() {
      return computer.run("%pip -q install imageio-ffmpeg pillow arabic-reshaper python-bidi\nimport imageio_ffmpeg,os\nff=imageio_ffmpeg.get_ffmpeg_exe()\nos.makedirs('/home/user/.local/bin',exist_ok=True)\nlink='/home/user/.local/bin/ffmpeg'\nif not os.path.exists(link): os.symlink(ff,link)\nimport urllib.request\nos.makedirs('/home/user/fonts',exist_ok=True)\nfp='/home/user/fonts/NotoNaskhArabic-Bold.ttf'\nif not os.path.exists(fp): urllib.request.urlretrieve('https://github.com/notofonts/notofonts.github.io/raw/main/fonts/NotoNaskhArabic/hinted/ttf/NotoNaskhArabic-Bold.ttf',fp)\nprint('ffmpeg ready:',ff,'| Arabic font:',fp,'| for Arabic in PIL use get_display(arabic_reshaper.reshape(text))')", "python", 120000);
    },
    async prepareVideoStack() {
      const media = await computer.prepareMedia();
      if (!media.ok) return media;
      // Cached in the thread's sandbox: later calls only verify. chrome-headless-shell comes from puppeteer.
      return computer.run(`set -e
mkdir -p /home/user/vstack && cd /home/user/vstack
if [ ! -f .ready ]; then
  (command -v apt-get >/dev/null && sudo -n apt-get -qq update && sudo -n DEBIAN_FRONTEND=noninteractive apt-get -qq install -y ffmpeg fonts-noto-core fonts-noto-color-emoji libnss3 libatk-bridge2.0-0 libgbm1 libxkbcommon0 libasound2 >/dev/null 2>&1) || true
  [ -f package.json ] || npm init -y >/dev/null
  npm i --silent --no-audit --no-fund puppeteer gsap three remotion @remotion/cli @remotion/renderer hyperframes >/dev/null 2>&1 || npm i --silent --no-audit --no-fund puppeteer gsap three >/dev/null
  npx --yes puppeteer browsers install chrome-headless-shell >/dev/null 2>&1 || true
  touch .ready
fi
echo "video stack ready: $(ls node_modules | grep -E '^(puppeteer|gsap|three|remotion|hyperframes)$' | tr '\\n' ' ') ffmpeg=$(command -v ffmpeg || echo bundled)"`, "bash", 300000);
    },
    async readFile(path) {
      if (!path.startsWith("/home/user/") || path.split("/").includes("..")) throw new Error("Export files only from /home/user/");
      const pending = box;
      if (!pending) throw new Error("Run code to create the file first");
      const sb = await pending;
      const res = await fetch(`https://49983-${sb.id}.${sb.domain}/files?path=${encodeURIComponent(path)}`, { headers: { ...(sb.token ? { "X-Access-Token": sb.token } : {}) }, signal: AbortSignal.timeout(60000) });
      if (!res.ok || !res.body) throw new Error("Produced file unavailable");
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = []; let size = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > 20971520) { await reader.cancel(); throw new Error("File exceeds 20 MB; compress or split it"); } chunks.push(value); }
      if (!size) throw new Error("Produced file is empty");
      const bytes = new Uint8Array(size); let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      return bytes;
    },
    async writeFile(path, bytes, mime = "application/octet-stream") {
      if (!path.startsWith("/home/user/") || path.split("/").includes("..")) throw new Error("Write files only under /home/user/");
      if (bytes.byteLength > 31457280) throw new Error("File exceeds 30 MB");
      const key = await getProviderKey("e2b");
      if (!key) throw new Error("The cloud computer is unavailable: no E2B key is configured.");
      box ??= open(key);
      const sb = await box;
      // Hand-built multipart body: identical bytes on workerd and Node, no runtime FormData differences.
      const boundary = `ceyo${crypto.randomUUID().replace(/-/g, "")}`;
      const name = (path.split("/").pop() || "file").replace(/["\r\n]/g, "");
      const head = new TextEncoder().encode(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: ${mime}\r\n\r\n`);
      const tail = new TextEncoder().encode(`\r\n--${boundary}--\r\n`);
      const body = new Uint8Array(head.byteLength + bytes.byteLength + tail.byteLength);
      body.set(head); body.set(bytes, head.byteLength); body.set(tail, head.byteLength + bytes.byteLength);
      const res = await fetch(`https://49983-${sb.id}.${sb.domain}/files?path=${encodeURIComponent(path)}`, { method: "POST", body, headers: { "Content-Type": `multipart/form-data; boundary=${boundary}`, ...(sb.token ? { "X-Access-Token": sb.token } : {}) }, signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`The cloud computer refused the file (${res.status}).`);
    },
    async close() {
      const pending = box;
      box = null;
      if (!pending) return;
      const sb = await pending.catch(() => null);
      if (!sb) return;
      if (scope) { const r = await fetch(`${API}/sandboxes/${sb.id}/pause`, { method: "POST", headers: { "X-API-Key": sb.key } }).catch(() => null); if (r && (r.ok || r.status === 409)) return; }
      await fetch(`${API}/sandboxes/${sb.id}`, { method: "DELETE", headers: { "X-API-Key": sb.key } }).catch(() => {});
    },
  };
  return computer;
}

/** One-shot run in a fresh sandbox that is killed right after. */
export async function runOnce(code: string, language: ComputerLanguage = "python", timeoutMs = 60_000) {
  const computer = createComputer();
  try {
    return await computer.run(code, language, timeoutMs);
  } finally {
    await computer.close();
  }
}
