/** Server-side sandbox for agent tools: code execution, web search/fetch.
 *  Runs on the server (not the browser Worker): blocks private networks,
 *  caps output, and never leaks secrets. */
const MAX_OUTPUT = 8000;
const clip = (s: string) => (s.length > MAX_OUTPUT ? `${s.slice(0, MAX_OUTPUT)}\n…[truncated]` : s);

function isBlockedHost(host: string): boolean {
  const h = host.toLowerCase();
  return (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h.endsWith(".local") ||
    /^(10|127)\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    h === "169.254.169.254" ||
    h === "metadata.google.internal"
  );
}

/** Runs model code on the isolated E2B cloud computer; fails closed without a key. */
export async function runSandboxCode(
  code: string,
  timeoutMs = 15_000,
  language: unknown = "javascript",
): Promise<{ ok: boolean; output: string }> {
  const { runOnce } = await import("@/lib/computer/e2b.server");
  const { normalizeLanguage } = await import("@/lib/computer/execution");
  return runOnce(code, normalizeLanguage(language), timeoutMs);
}

export async function serverWebFetch(rawUrl: string): Promise<{ ok: boolean; output: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, output: "Invalid URL" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
    return { ok: false, output: "Only http/https URLs are allowed" };
  if (isBlockedHost(parsed.hostname))
    return { ok: false, output: "Private network addresses are blocked" };
  const attempts = [parsed.toString()];
  let last = "";
  for (const url of attempts) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 20_000);
      const resp = await fetch(url, {
        headers: { Accept: "text/plain", "User-Agent": "MegsyAgent/1.0" },
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (!resp.ok) {
        last = `Fetch failed with ${resp.status}`;
        continue;
      }
      const text = await resp.text();
      if (text.trim().length > 50) return { ok: true, output: clip(text) };
      last = "Page returned almost no text";
    } catch (e: any) {
      last = `Fetch failed: ${String(e?.message || e).slice(0, 200)}`;
    }
  }
  // Direct fetch failed/thin: Nimble extract (rendered Markdown) when a key
  // is configured; fail-soft to the direct-fetch error otherwise.
  try {
    const { nimbleExtract } = await import("@/lib/search/nimbleCore.server");
    const page = await nimbleExtract(parsed.toString());
    if (page) return { ok: true, output: clip(page.text) };
  } catch { /* fall through */ }
  return { ok: false, output: last || "Fetch failed" };
}

export async function serverWebSearch(
  query: string,
  news = false,
): Promise<{ ok: boolean; output: string }> {
  const q = query.trim().slice(0, 300);
  if (!q) return { ok: false, output: "A query is required." };
  const { webSearch } = await import("@/lib/search/webSearchCore.server");
  const r = await webSearch(q, 8, 0, news ? { focus: "news", timeRange: "week" } : {});
  if (!r.results.length) return { ok: false, output: r.error || "No results" };
  return { ok: true, output: clip(r.results.map((x) => `- ${x.title}\n  ${x.url}\n  ${x.snippet}`).join("\n")) };
}
