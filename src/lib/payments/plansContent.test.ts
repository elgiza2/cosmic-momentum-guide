import { describe, expect, it } from "vitest";
import {
  dailyTokenLimitForPlan, PLAN_DAILY_TOKEN_LIMITS, PLAN_PRICES,
  playGiftProductId, playProductId, priceOf, promotionalPrice,
} from "./plans";

/**
 * Tests for the pricing page content the live browser tests verified by hand:
 * the three paid tiers are $20 / $60 / $120 per month (no 3-day trial, free
 * tier is permanent at 50,000 tokens/day), with yearly prices, token caps,
 * Play product ids and promotion math. The server prices every order from
 * here, never from the browser.
 */

describe("PLAN_PRICES", () => {
  it("prices the three tiers at $20 / $60 / $120 per month", () => {
    expect(PLAN_PRICES.plus.monthly).toBe(20);
    expect(PLAN_PRICES.pro.monthly).toBe(60);
    expect(PLAN_PRICES.ultra.monthly).toBe(120);
  });
  it("has a yearly price for every tier", () => {
    expect(PLAN_PRICES.plus.yearly).toBe(199);
    expect(PLAN_PRICES.pro.yearly).toBe(599);
    expect(PLAN_PRICES.ultra.yearly).toBe(999);
  });
  it("makes yearly cheaper than 12 monthly payments", () => {
    for (const tier of ["plus", "pro", "ultra"] as const) {
      expect(PLAN_PRICES[tier].yearly!).toBeLessThan(PLAN_PRICES[tier].monthly! * 12);
    }
  });
  it("keeps the tiers ordered by price", () => {
    expect(PLAN_PRICES.plus.monthly!).toBeLessThan(PLAN_PRICES.pro.monthly!);
    expect(PLAN_PRICES.pro.monthly!).toBeLessThan(PLAN_PRICES.ultra.monthly!);
  });
  it("has no free tier price (free is $0 by design, not a plan row)", () => {
    expect((PLAN_PRICES as Record<string, unknown>).free).toBeUndefined();
  });
});

describe("priceOf", () => {
  it("returns the monthly price for each tier", () => {
    expect(priceOf("plus", "monthly")).toBe(20);
    expect(priceOf("pro", "monthly")).toBe(60);
    expect(priceOf("ultra", "monthly")).toBe(120);
  });
  it("returns the yearly price for each tier", () => {
    expect(priceOf("plus", "yearly")).toBe(199);
    expect(priceOf("pro", "yearly")).toBe(599);
    expect(priceOf("ultra", "yearly")).toBe(999);
  });
  it("returns null for an unknown tier", () => {
    expect(priceOf("mega", "monthly")).toBeNull();
    expect(priceOf("", "monthly")).toBeNull();
  });
  it("returns null for an unknown interval", () => {
    expect(priceOf("plus", "weekly")).toBeNull();
    expect(priceOf("plus", "")).toBeNull();
  });
  it("returns null for a free tier (not sold)", () => {
    expect(priceOf("free", "monthly")).toBeNull();
  });
});

describe("PLAN_DAILY_TOKEN_LIMITS", () => {
  it("gives the free tier 50,000 tokens/day", () => {
    expect(PLAN_DAILY_TOKEN_LIMITS.free).toBe(50_000);
  });
  it("raises the cap with each paid tier", () => {
    expect(PLAN_DAILY_TOKEN_LIMITS.plus).toBe(250_000);
    expect(PLAN_DAILY_TOKEN_LIMITS.pro).toBe(500_000);
    expect(PLAN_DAILY_TOKEN_LIMITS.ultra).toBe(1_000_000);
  });
  it("keeps the caps ordered free < plus < pro < ultra", () => {
    expect(PLAN_DAILY_TOKEN_LIMITS.free).toBeLessThan(PLAN_DAILY_TOKEN_LIMITS.plus);
    expect(PLAN_DAILY_TOKEN_LIMITS.plus).toBeLessThan(PLAN_DAILY_TOKEN_LIMITS.pro);
    expect(PLAN_DAILY_TOKEN_LIMITS.pro).toBeLessThan(PLAN_DAILY_TOKEN_LIMITS.ultra);
  });
});

describe("dailyTokenLimitForPlan", () => {
  it("returns the cap for a known plan", () => {
    expect(dailyTokenLimitForPlan("plus")).toBe(250_000);
    expect(dailyTokenLimitForPlan("pro")).toBe(500_000);
    expect(dailyTokenLimitForPlan("ultra")).toBe(1_000_000);
    expect(dailyTokenLimitForPlan("free")).toBe(50_000);
  });
  it("is case-insensitive", () => {
    expect(dailyTokenLimitForPlan("Plus")).toBe(250_000);
    expect(dailyTokenLimitForPlan("PRO")).toBe(500_000);
  });
  it("falls back to the free cap for unknown, empty or missing plans", () => {
    expect(dailyTokenLimitForPlan("mega")).toBe(50_000);
    expect(dailyTokenLimitForPlan("")).toBe(50_000);
    expect(dailyTokenLimitForPlan(null)).toBe(50_000);
    expect(dailyTokenLimitForPlan(undefined)).toBe(50_000);
  });
});

describe("playProductId / playGiftProductId", () => {
  it("builds the subscription product id as ceyo_<tier>_<interval>", () => {
    expect(playProductId("plus", "monthly")).toBe("ceyo_plus_monthly");
    expect(playProductId("pro", "yearly")).toBe("ceyo_pro_yearly");
    expect(playProductId("ultra", "monthly")).toBe("ceyo_ultra_monthly");
  });
  it("builds the gift product id with a gift prefix", () => {
    expect(playGiftProductId("plus", "monthly")).toBe("ceyo_gift_plus_monthly");
    expect(playGiftProductId("ultra", "yearly")).toBe("ceyo_gift_ultra_yearly");
  });
  it("keeps gift and subscription ids distinct", () => {
    expect(playGiftProductId("pro", "monthly")).not.toBe(playProductId("pro", "monthly"));
  });
});

describe("promotionalPrice", () => {
  it("applies a 50% discount", () => {
    expect(promotionalPrice(20, 50)).toBe(10);
    expect(promotionalPrice(60, 50)).toBe(30);
    expect(promotionalPrice(120, 50)).toBe(60);
  });
  it("applies a 60% discount", () => {
    expect(promotionalPrice(20, 60)).toBe(8);
    expect(promotionalPrice(60, 60)).toBe(24);
  });
  it("returns the full price for a 0% discount", () => {
    expect(promotionalPrice(20, 0)).toBe(20);
  });
  it("rounds to cents", () => {
    expect(promotionalPrice(199, 50)).toBe(99.5);
  });
  it("rejects a discount that is not 0, 50 or 60", () => {
    expect(() => promotionalPrice(20, 10)).toThrow("Invalid subscription promotion");
    expect(() => promotionalPrice(20, 100)).toThrow("Invalid subscription promotion");
    expect(() => promotionalPrice(20, -5)).toThrow("Invalid subscription promotion");
  });
  it("rejects a negative or non-finite price", () => {
    expect(() => promotionalPrice(-20, 50)).toThrow("Invalid subscription promotion");
    expect(() => promotionalPrice(NaN, 50)).toThrow("Invalid subscription promotion");
    expect(() => promotionalPrice(Infinity, 50)).toThrow("Invalid subscription promotion");
  });
});
