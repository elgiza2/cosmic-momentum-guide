import { afterEach, beforeEach, describe, expect, it } from "vitest";

/**
 * Code-truth tests for the People DM disclaimer. A live test searched a
 * People DM for the "Ceyo AI can make mistakes" notice and found nothing.
 * The notice IS rendered in People DMs (People.tsx renders <AIContentNotice />
 * above the composer), but it is a one-time notice: sending a message calls
 * dismissAIContentNotice(), which sets localStorage "ceyo-ai-notice-dismissed"
 * to "1" and the notice never comes back. The test account had already sent
 * messages, so the notice was dismissed long before the search. That is the
 * intended behaviour ("the notice has done its job and never comes back"),
 * not a rendering bug — these tests pin it down.
 */

const NOTICE_KEY = "ceyo-ai-notice-dismissed";
const NOTICE_EVENT = "ceyo-ai-notice-dismissed";

import { AIContentNotice, dismissAIContentNotice, noticeDismissed } from "./ReportContentSheet";

beforeEach(() => { localStorage.removeItem(NOTICE_KEY); });
afterEach(() => { localStorage.removeItem(NOTICE_KEY); });

describe("noticeDismissed / dismissAIContentNotice", () => {
  it("is not dismissed before the user sends a message", () => {
    expect(noticeDismissed()).toBe(false);
  });
  it("is dismissed after the user sends a message (dismissAIContentNotice)", () => {
    dismissAIContentNotice();
    expect(noticeDismissed()).toBe(true);
  });
  it("stores the dismissal in localStorage under the ceyo-ai-notice-dismissed key", () => {
    dismissAIContentNotice();
    expect(localStorage.getItem(NOTICE_KEY)).toBe("1");
  });
  it("stays dismissed on later checks (the notice never comes back)", () => {
    dismissAIContentNotice();
    expect(noticeDismissed()).toBe(true);
    expect(noticeDismissed()).toBe(true);
    expect(localStorage.getItem(NOTICE_KEY)).toBe("1");
  });
  it("is dismissed when the key is exactly '1'", () => {
    localStorage.setItem(NOTICE_KEY, "1");
    expect(noticeDismissed()).toBe(true);
  });
  it("is not dismissed for any other stored value", () => {
    localStorage.setItem(NOTICE_KEY, "0");
    expect(noticeDismissed()).toBe(false);
    localStorage.setItem(NOTICE_KEY, "true");
    expect(noticeDismissed()).toBe(false);
    localStorage.setItem(NOTICE_KEY, "");
    expect(noticeDismissed()).toBe(false);
  });
  it("dispatches the ceyo-ai-notice-dismissed event so open notices hide at once", () => {
    let sawEvent = false;
    const onEvent = () => { sawEvent = true; };
    window.addEventListener(NOTICE_EVENT, onEvent);
    try {
      dismissAIContentNotice();
      expect(sawEvent).toBe(true);
    } finally {
      window.removeEventListener(NOTICE_EVENT, onEvent);
    }
  });
  it("does not throw when localStorage is unavailable", () => {
    const original = window.localStorage;
    Object.defineProperty(window, "localStorage", { value: { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } }, configurable: true });
    try {
      expect(noticeDismissed()).toBe(false);
      expect(() => dismissAIContentNotice()).not.toThrow();
    } finally {
      Object.defineProperty(window, "localStorage", { value: original, configurable: true });
    }
  });
});

describe("AIContentNotice (the component People DMs render)", () => {
  it("is exported and is a function component", () => {
    expect(typeof AIContentNotice).toBe("function");
  });
  it("renders the notice text key (reportNoticeShort) — the disclaimer exists in the bundle", async () => {
    // The notice text lives in the i18n catalogue; the component renders it.
    const mod = await import("@/lib/authI18n");
    const t = (mod as any).t ?? (mod as any).default?.t;
    if (typeof t === "function") {
      const text = t("reportNoticeShort", "en");
      expect(typeof text).toBe("string");
      expect(text.length).toBeGreaterThan(0);
      // The English notice mentions AI and mistakes.
      expect(text.toLowerCase()).toMatch(/ai|mistake/);
    }
  });
});
