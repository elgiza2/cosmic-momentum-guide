import { z } from "zod";

/** Disconnecting one control client must not destroy the remote task session. */
export const browserSessionLifetime = { timeout: 600, keepAlive: true };
/** Never replay an action which may already have changed the account. */
export function canRetryBrowserRead(action: string, error: string) {
  return ["read", "look"].includes(action) && /closed|disconnect|ECONNRESET|websocket|connect_over_cdp/i.test(error);
}

/** A page that does not answer within this long counts as hung; the session is restarted. */
export const BROWSER_STEP_TIMEOUT_MS = 30_000;
export const BROWSER_MAX_ATTEMPTS = 3;
/** Repeatable actions are retried after a hang or a dropped connection, on a fresh session from the 2nd retry on. */
export function browserRecovery(action: string, error: string, attempt: number): { retry: boolean; restart: boolean; waitMs: number } {
  const repeatable = ["navigate", "read", "look"].includes(action);
  const broken = /timed out|timeout|closed|disconnect|ECONNRESET|websocket|connect_over_cdp|Target page|crash|net::ERR/i.test(error);
  if (!repeatable || !broken || attempt >= BROWSER_MAX_ATTEMPTS) return { retry: false, restart: false, waitMs: 0 };
  return { retry: true, restart: attempt >= 1 || /timed out|timeout|crash/i.test(error), waitMs: 1000 * 2 ** (attempt - 1) };
}

/** Providers end a browser about 10 minutes after it starts. */
export const BROWSER_SESSION_MS = 600_000;
/** A browser an earlier reply left open is reused only while it clearly has time left. */
export function canResumeBrowser(expiresAt: string | null | undefined, now = Date.now()) {
  const end = expiresAt ? Date.parse(expiresAt) : NaN;
  return Number.isFinite(end) && end - now > 45_000;
}
/** The browser stays open for the next message while the user signs in, or when the bot answered straight after working in it. */
export function keepBrowserOpen(state: { handoff: boolean; idleMs: number; remainingMs: number }) {
  return state.remainingMs > 60_000 && (state.handoff || state.idleMs < 120_000);
}
/** The connection never opened: nothing ran on the page and that browser has ended. */
export function browserNeverConnected(error: string) {
  return /websocket connection failed/i.test(error);
}

export function withBrowserTimeout<T>(work: Promise<T>, ms = BROWSER_STEP_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hung = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`Browser page timed out after ${Math.round(ms / 1000)}s`)), ms); });
  return Promise.race([work, hung]).finally(() => clearTimeout(timer));
}

export const browserAction = z.object({
  action: z.enum(["navigate", "read", "click", "fill", "press", "login", "look", "show_user", "click_at", "type_text"]),
  x: z.number().int().min(0).max(4000).optional(),
  y: z.number().int().min(0).max(4000).optional(),
  question: z.string().max(1000).optional(),
  url: z.string().url().optional(),
  selector: z.string().min(1).max(500).optional(),
  value: z.string().max(10000).optional(),
});
export function publicBrowserUrl(raw: string) {
  const url = new URL(raw);
  const host = url.hostname.toLowerCase();
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || !host.includes(".") || host.includes(":") || /^\d+\.\d+\.\d+\.\d+$/.test(host)) throw new Error("Use a public website URL");
  return url.href;
}