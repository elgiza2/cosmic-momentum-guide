import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/legacyClient", () => ({ supabase: { auth: { getUser: vi.fn(async () => ({ data: { user: null } })) } } }));
vi.mock("@/lib/payRegion", () => ({ setPayRegion: vi.fn() }));
import { setPayRegion } from "@/lib/payRegion";
import { initUserLang, setUserLang, t } from "./authI18n";
import { loadBundledLanguage } from "./i18n/bundledLocales";

describe("saved app language", () => {
  const mockedSetPayRegion = vi.mocked(setPayRegion);
  const originalLanguage = window.navigator.language;
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    Object.defineProperty(window.navigator, "language", { value: originalLanguage, configurable: true });
  });
  it("keeps the selected language on a subsequent startup", async () => {
    localStorage.setItem("ceyo_language", "fr");
    expect(await initUserLang()).toBe("fr");
    expect(document.documentElement.lang).toBe("fr");
    // initUserLang fires the dictionary load without awaiting it; wait for
    // the chunk before asserting on translated strings.
    expect(await loadBundledLanguage("fr")).toBe(true);
    expect(t("settingsTitle")).toBe("Paramètres");
  });
  it("uses right-to-left layout for Persian", async () => {
    await setUserLang("fa", { syncRemote: false });
    expect(document.documentElement.dir).toBe("rtl");
    expect(localStorage.getItem("app_lang")).toBe("fa");
  });
  it("defaults to English instead of following the browser when the stored choice is 'system'", async () => {
    // An Arabic browser must not auto-switch the app to Arabic RTL.
    Object.defineProperty(window.navigator, "language", { value: "ar-EG", configurable: true });
    Object.defineProperty(window.navigator, "languages", { value: ["ar-EG", "ar", "en"], configurable: true });
    localStorage.setItem("ceyo_language", "system");
    expect(await initUserLang()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
  });
  it("does not flip the billing region for a stored 'system' choice", async () => {
    Object.defineProperty(window.navigator, "language", { value: "ar-EG", configurable: true });
    localStorage.setItem("ceyo_language", "system");
    await initUserLang();
    // The pay region stays whatever signup/the browser guess resolved it
    // to; the language default must not rewrite it to "global".
    expect(mockedSetPayRegion).not.toHaveBeenCalled();
  });
  it("keeps an explicitly chosen Arabic language with its billing zone", async () => {
    localStorage.setItem("ceyo_language", "ar-eg");
    expect(await initUserLang()).toBe("ar-eg");
    expect(document.documentElement.dir).toBe("rtl");
    expect(mockedSetPayRegion).toHaveBeenCalledWith("arab");
  });
  it("uses English and the global zone on a first visit", async () => {
    expect(await initUserLang()).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(mockedSetPayRegion).toHaveBeenCalledWith("global");
  });
});