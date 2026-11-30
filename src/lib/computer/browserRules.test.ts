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
