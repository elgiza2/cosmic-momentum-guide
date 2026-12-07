import { describe, expect, it } from "vitest";
import { gateState, subscribeGatePrompt, subscribeGateFallback } from "./subscribeGate";
import { PAGE_LANGS, marketingPaths } from "@/components/landing/localePages";
import { COUNTRY_PAGES } from "@/components/countries/list";
import { landingRedirect } from "@/config/domains";

describe("subscribe gate", () => {
  const free = { hasAccess: true, isPaid: false, plan: "free", tokensToday: 10, tokenLimit: 50_000 };
  const capped = { hasAccess: false, isPaid: false, plan: "free", tokensToday: 50_000, tokenLimit: 50_000 };
  const denied = { hasAccess: false, isPaid: false, plan: "free", tokensToday: 0, tokenLimit: 50_000 };
  it("no access reads as no_access", () => expect(gateState(denied)).toBe("no_access"));
  it("used-up daily cap reads as daily_limit", () => expect(gateState(capped)).toBe("daily_limit"));
  it("usage left reads as no_access, not a trial state", () => expect(gateState(free)).toBe("no_access"));
  it("prompt forbids executing tasks", () => expect(subscribeGatePrompt(denied)).toMatch(/Do NOT carry out/));
  it("prompt describes the free plan, never a trial", () => {
    expect(subscribeGatePrompt(denied)).toMatch(/50,000 tokens a day/);
    expect(subscribeGatePrompt(denied)).not.toMatch(/trial/i);
    expect(subscribeGatePrompt(denied)).toMatch(/\[See plans\]\(\/pricing\)/);
  });
  it("prompt tells a capped user the limit renews tomorrow", () => {
    expect(subscribeGatePrompt(capped)).toMatch(/renews tomorrow/);
  });
  it("fallback offers the free plan, never a trial", () => {
    expect(subscribeGateFallback("hello")).toMatch(/50,000 tokens a day/);
    expect(subscribeGateFallback("hello")).not.toMatch(/trial/i);
    expect(subscribeGateFallback("مرحبا")).toMatch(/50,000 توكن/);
  });
});
describe("locale pages", () => {
  it("covers 10 languages", () => expect(PAGE_LANGS.length).toBe(10));
  it("sitemap lists every language page and each country page once", () => expect(marketingPaths()).toHaveLength(3 + 30 + PAGE_LANGS.length * 2 + 1 + COUNTRY_PAGES.length));
  it("pricing and locale pages stay on the marketer landing host", () => { expect(landingRedirect("matra.ceyo.app", "/pricing")).toBeNull(); expect(landingRedirect("matra.ceyo.app", "/ar/eg")).toBeNull(); });
});
