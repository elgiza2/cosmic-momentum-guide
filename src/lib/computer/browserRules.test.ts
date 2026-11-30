import { describe, expect, it } from "vitest";
import { publicBrowserUrl, browserAction, browserSessionLifetime, canRetryBrowserRead } from "./browserRules";
describe("bot browser boundaries", () => {
  it("keeps the remote browser alive between control connections", () => { expect(browserSessionLifetime.keepAlive).toBe(true); });
  it("retries disconnected observations", () => { expect(canRetryBrowserRead("read", "websocket disconnected")).toBe(true); });
  it("never repeats account writes after an uncertain disconnect", () => { for (const action of ["click", "fill", "press", "type_text", "click_at"]) expect(canRetryBrowserRead(action, "websocket disconnected")).toBe(false); });
  it("allows the user's Telegram web login", () => { expect(publicBrowserUrl("https://web.telegram.org/")).toBe("https://web.telegram.org/"); });
  it("rejects local network targets", () => { for (const url of ["http://localhost/", "http://app.localhost/", "http://127.0.0.1/", "http://192.168.1.1/", "file:///etc/passwd", "https://a.internal/"]) expect(() => publicBrowserUrl(url)).toThrow(); });
  it("rejects arbitrary browser scripts", () => { expect(browserAction.safeParse({ action: "evaluate", value: "process.env" }).success).toBe(false); });
});describe("vision browser actions", () => {
  it("accepts coordinate clicks from a look", () => { expect(browserAction.safeParse({ action: "click_at", x: 640, y: 400 }).success).toBe(true); });
  it("rejects off-screen coordinates", () => { expect(browserAction.safeParse({ action: "click_at", x: -5, y: 9000 }).success).toBe(false); });
});

import { browserRecovery as rec } from "./browserRules";
describe("browser recovery", () => {
  it("retries a hung page on a fresh session with backoff", () => {
    expect(rec("navigate", "Browser page timed out after 30s", 1)).toEqual({ retry: true, restart: true, waitMs: 1000 });
    expect(rec("read", "websocket closed", 2)).toEqual({ retry: true, restart: true, waitMs: 2000 });
  });
  it("stops after three attempts and never repeats write actions", () => {
    expect(rec("navigate", "timed out", 3).retry).toBe(false);
    expect(rec("click", "timed out", 1).retry).toBe(false);
  });
});


import { canResumeBrowser, keepBrowserOpen, browserNeverConnected } from "./browserRules";
describe("browser stays usable across replies", () => {
  const now = Date.parse("2026-12-01T00:00:00Z");
  it("continues in a window that still has time left, never in an ended one", () => {
    expect(canResumeBrowser("2026-12-01T00:05:00Z", now)).toBe(true);
    expect(canResumeBrowser("2026-12-01T00:00:20Z", now)).toBe(false);
    expect(canResumeBrowser(null, now)).toBe(false);
  });
  it("keeps the window open while the user signs in or the bot just used it", () => {
    expect(keepBrowserOpen({ handoff: true, idleMs: 400_000, remainingMs: 300_000 })).toBe(true);
    expect(keepBrowserOpen({ handoff: false, idleMs: 20_000, remainingMs: 300_000 })).toBe(true);
  });
  it("closes a window the bot stopped using or that is about to end", () => {
    expect(keepBrowserOpen({ handoff: false, idleMs: 300_000, remainingMs: 300_000 })).toBe(false);
    expect(keepBrowserOpen({ handoff: true, idleMs: 0, remainingMs: 30_000 })).toBe(false);
  });
  it("treats a connection that never opened as an ended window, unlike a mid-action drop", () => {
    expect(browserNeverConnected("Error: Browser websocket connection failed")).toBe(true);
    expect(browserNeverConnected("Error: Browser websocket disconnected")).toBe(false);
  });
});
