import { z } from "zod";

const id = z.string().min(1).max(200).regex(/^[a-zA-Z0-9_-]+$/);
const sessionSchema = z.object({ id, wsEndpoint: z.string().startsWith("wss://"), liveUrl: z.string().startsWith("https://") });
export class HyperbrowserRejected extends Error {
  constructor(readonly status: number) { super(`Hyperbrowser unavailable (HTTP ${status})`); }
}
export const hyperbrowserCanFallback = (error: unknown) => error instanceof HyperbrowserRejected && [401, 402, 403, 404, 429, 503].includes(error.status);

/** CDP controllers disconnect after each tool step; the user's window must stay open. */
export function hyperbrowserConnectUrl(endpoint: string) {
  const url = new URL(endpoint);
  if (url.protocol !== "wss:") throw new Error("Hyperbrowser returned an invalid connection");
  url.searchParams.set("keepAlive", "true");
  return url.toString();
}

/** Fetch-only adapter: no desktop SDK or browser binaries in the server runtime. */
export function hyperbrowser(key: string, request = fetch) {
  async function api(path: string, method: string, body?: object) {
    const response = await request(`https://api.hyperbrowser.ai/api${path}`, {
      method, redirect: "manual", signal: AbortSignal.timeout(15_000),
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new HyperbrowserRejected(response.status);
    return response;
  }
  const stop = async (sessionId: string) => { await api(`/session/${id.parse(sessionId)}/stop`, "PUT"); };
  return {
    async createProfile() {
      return z.object({ id }).parse(await (await api("/profile", "POST", {})).json()).id;
    },
    async open(profileId: string) {
      const raw: unknown = await (await api("/session", "POST", {
        profile: { id: id.parse(profileId), persistChanges: true }, timeoutMinutes: 10,
        screen: { width: 1280, height: 800 }, useProxy: false, solveCaptchas: false,
        enableWebRecording: false, enableVideoWebRecording: false, viewOnlyLiveView: false,
      })).json();
      const parsed = sessionSchema.safeParse(raw);
      if (parsed.success) return { ...parsed.data, wsEndpoint: hyperbrowserConnectUrl(parsed.data.wsEndpoint) };
      const partial = z.object({ id }).safeParse(raw);
      if (partial.success) await stop(partial.data.id).catch(() => undefined);
      throw new Error("Hyperbrowser returned an incomplete session");
    },
    stop,
  };
}