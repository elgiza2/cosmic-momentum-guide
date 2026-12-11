/** Browser-safe plan prices (USD). The server prices every order from here, never from the browser. */
export type Tier = "plus" | "pro" | "ultra";
export type BillingInterval = "monthly" | "yearly";

export const PLAN_PRICES: Record<Tier, Partial<Record<BillingInterval, number>>> = {
  plus: { monthly: 20, yearly: 199 },
  pro: { monthly: 60, yearly: 599 },
  ultra: { monthly: 120, yearly: 999 },
};

/** 7-day free Plus trial, web-only in v1, with no card linking at any point during
 * the trial. Full Plus limits apply; converting uses the existing first-month
 * promotion below (50% off $20 = $10 on Kashier), never a second discount. */
export const TRIAL_DAYS = 7;
export const TRIAL_TIER: Tier = "plus";
export const TRIAL_DISCOUNT_PERCENT = 50;

/** Daily token allowance per plan, renewing every UTC day. The free tier is
 * permanent (50,000 tokens/day, one bot, no card); eligible new users may also
 * start the 7-day Plus trial above. The database RPCs enforce the caps and must
 * be updated by the operator (Lovable) with the confirmed limits; this map is the
 * app-side source of truth for gating fallbacks and display. */
export const PLAN_DAILY_TOKEN_LIMITS: Record<"free" | Tier, number> = {
  free: 50_000,
  plus: 250_000,
  pro: 500_000,
  ultra: 1_000_000,
};

/** Daily token cap for a plan name; unknown/empty plans get the free-tier cap. */
export function dailyTokenLimitForPlan(plan: string | null | undefined): number {
  const key = (plan || "free").toLowerCase() as "free" | Tier;
  return PLAN_DAILY_TOKEN_LIMITS[key] ?? PLAN_DAILY_TOKEN_LIMITS.free;
}

/** Price for a tier/interval, or null when that combination is not sold. */
export function priceOf(tier: string, interval: string): number | null {
  const row = PLAN_PRICES[tier as Tier];
  const value = row?.[interval as BillingInterval];
  return typeof value === "number" ? value : null;
}

/** Google Play product id for a tier/interval (configure the same ids in Play Console). */
export const playProductId = (tier: Tier, interval: BillingInterval) => `ceyo_${tier}_${interval}`;

/** Google Play one-time product id for a gift card (create the same ids in Play Console at the plan price). */
export const playGiftProductId = (tier: Tier, interval: BillingInterval) => `ceyo_gift_${tier}_${interval}`;

/** Discounts are applied only to verified billing cycles, not calendar guesses. */
export function promotionalPrice(fullPrice: number, discountPercent: number): number {
  if (!Number.isFinite(fullPrice) || fullPrice < 0 || ![0, 50, 60].includes(discountPercent)) throw new Error("Invalid subscription promotion");
  return Math.round(fullPrice * (100 - discountPercent)) / 100;
}
