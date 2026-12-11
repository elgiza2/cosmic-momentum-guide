import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyTheme, forceDarkTheme, getStoredTheme, isAuthPath, prefersDark,
  resolveTheme, setTheme, THEME_STORAGE_KEY,
} from "./theme";

/**
 * Tests for the theme switch the live browser tests verified by hand (light /
 * dark toggle, auth screens always dark). Logic only: which theme resolves
 * for a mode + path, what is stored, and what is painted on <html>.
 */

beforeEach(() => {
  localStorage.removeItem(THEME_STORAGE_KEY);
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.classList.remove("dark", "light");
});
afterEach(() => {
  localStorage.removeItem(THEME_STORAGE_KEY);
  vi.unstubAllGlobals();
});

describe("isAuthPath", () => {
  it("matches the auth screens", () => {
    for (const path of ["/auth", "/login", "/signin", "/sign-in", "/signup", "/sign-up", "/register", "/reset-password"]) {
      expect(isAuthPath(path)).toBe(true);
    }
  });
  it("matches sub-paths of an auth screen", () => {
    expect(isAuthPath("/auth/callback")).toBe(true);
    expect(isAuthPath("/login/verify")).toBe(true);
    expect(isAuthPath("/reset-password/confirm")).toBe(true);
  });
  it("does not match app screens", () => {
    expect(isAuthPath("/")).toBe(false);
    expect(isAuthPath("/chat")).toBe(false);
    expect(isAuthPath("/settings")).toBe(false);
    expect(isAuthPath("/pricing")).toBe(false);
    expect(isAuthPath("/authentic")).toBe(false);
  });
});

describe("getStoredTheme", () => {
  it("defaults to dark when nothing is stored", () => {
    expect(getStoredTheme()).toBe("dark");
  });
  it("returns a stored light, dark or system mode", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(getStoredTheme()).toBe("light");
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(getStoredTheme()).toBe("dark");
    localStorage.setItem(THEME_STORAGE_KEY, "system");
    expect(getStoredTheme()).toBe("system");
  });
  it("falls back to dark for an unknown stored value", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "pink");
    expect(getStoredTheme()).toBe("dark");
    localStorage.setItem(THEME_STORAGE_KEY, "");
    expect(getStoredTheme()).toBe("dark");
  });
});

describe("prefersDark", () => {
  it("returns true when the OS prefers dark", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    expect(prefersDark()).toBe(true);
  });
  it("returns false when the OS prefers light", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
    expect(prefersDark()).toBe(false);
  });
  it("returns false when matchMedia is unavailable", () => {
    vi.stubGlobal("matchMedia", undefined);
    expect(prefersDark()).toBe(false);
  });
});

describe("resolveTheme", () => {
  it("paints dark on auth screens no matter the stored mode", () => {
    expect(resolveTheme("light", "/login")).toBe("dark");
    expect(resolveTheme("system", "/auth")).toBe("dark");
    expect(resolveTheme("dark", "/reset-password")).toBe("dark");
  });
  it("returns the stored mode for app screens", () => {
    expect(resolveTheme("light", "/chat")).toBe("light");
    expect(resolveTheme("dark", "/chat")).toBe("dark");
    expect(resolveTheme("light", "/")).toBe("light");
  });
  it("follows the OS when the mode is system", () => {
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
    expect(resolveTheme("system", "/chat")).toBe("dark");
    vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: false }));
    expect(resolveTheme("system", "/chat")).toBe("light");
  });
});

describe("applyTheme", () => {
  it("paints the resolved theme onto <html> and returns it", () => {
    const theme = applyTheme("light");
    expect(theme).toBe("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });
  it("paints dark and toggles the dark class", () => {
    applyTheme("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });
  it("defaults to the stored theme when no mode is given", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(applyTheme()).toBe("light");
  });
  it("is safe to call repeatedly", () => {
    applyTheme("light");
    applyTheme("light");
    applyTheme("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});

describe("setTheme", () => {
  it("stores the mode and paints it", () => {
    setTheme("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });
  it("dispatches a megsy:theme event with the mode", () => {
    let seen: string | null = null;
    const onTheme = (e: Event) => { seen = (e as CustomEvent).detail; };
    window.addEventListener("megsy:theme", onTheme);
    try {
      setTheme("dark");
      expect(seen).toBe("dark");
    } finally {
      window.removeEventListener("megsy:theme", onTheme);
    }
  });
});

describe("forceDarkTheme", () => {
  it("paints dark and returns a cleanup that restores the stored theme", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    applyTheme("light");
    const cleanup = forceDarkTheme();
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    cleanup();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });
});
