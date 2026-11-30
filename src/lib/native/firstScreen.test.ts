import { describe, expect, it, vi } from "vitest";
import { hasVisibleContent, isFirstScreenReady, waitForFirstScreen } from "./firstScreen";

describe("Android splash waits for the first screen", () => {
  it("accepts the initial Google/email choice without waiting for an email input", () => {
    document.body.innerHTML = '<main class="megsy-auth-screen"><section class="megsy-auth-actions"><button>Continue with email</button></section></main>';
    expect(isFirstScreenReady()).toBe(true);
  });
  it("does not mistake its own retry alert for a loaded app", () => {
    document.body.innerHTML = '<div class="android-splash"><p role="alert">Failed</p><button>Retry</button></div>';
    expect(isFirstScreenReady()).toBe(false);
  });
  it("keeps an unready workspace covered despite other alerts", () => {
    document.body.innerHTML = '<main class="agent-hub" data-first-screen-ready="false"></main><p role="alert">Notice</p>';
    expect(isFirstScreenReady()).toBe(false);
    document.querySelector('main')?.setAttribute('data-first-screen-ready', 'true');
    expect(isFirstScreenReady()).toBe(true);
  });
  it("ignores splash text and hidden boot scripts", () => {
    document.body.innerHTML = '<div id="splash">Loading Ceyo</div><script>boot()</script><p hidden>Hidden screen</p>';
    expect(hasVisibleContent(document, document.getElementById("splash"))).toBe(false);
  });
  it("does not lift until the actual workspace is ready", async () => {
    document.body.innerHTML = '<main data-first-screen-ready="false">Loading workspace</main>';
    const root = document.querySelector("main");
    let lifted = false;
    const wait = waitForFirstScreen(() => null, { quietMs: 20, maxMs: 2000, ready: () => root?.getAttribute("data-first-screen-ready") === "true" });
    void wait.promise.then(() => { lifted = true; });
    await new Promise(r => setTimeout(r, 50));
    expect(lifted).toBe(false);
    root?.setAttribute("data-first-screen-ready", "true");
    await vi.waitFor(() => expect(lifted).toBe(true), { timeout: 500 });
  });
  it("stays while the page is empty and lifts once the app has drawn something", async () => {
    document.body.innerHTML = "";
    let lifted = false;
    const wait = waitForFirstScreen(() => null, { quietMs: 30, maxMs: 5000 });
    void wait.promise.then(() => { lifted = true; });
    await new Promise((r) => setTimeout(r, 80));
    expect(lifted).toBe(false);
    const el = document.createElement("p");
    el.textContent = "Hello";
    document.body.appendChild(el);
    await new Promise((r) => setTimeout(r, 120));
    expect(lifted).toBe(true);
  });
  it("never waits longer than the safety limit", async () => {
    document.body.innerHTML = "";
    const started = Date.now();
    await waitForFirstScreen(() => null, { maxMs: 60 }).promise;
    expect(Date.now() - started).toBeLessThan(1000);
  });
});
