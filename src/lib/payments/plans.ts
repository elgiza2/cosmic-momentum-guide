/** Browser-safe plan prices (USD). The server prices every order from here, never from the browser. */
export type Tier = "plus" | "pro" | "ultra";
export type BillingInterval = "monthly" | "yearly";

export const PLAN_PRICES: Record<Tier, Partial<Record<BillingInterval, number>>> = {
  plus: { monthly: 20, yearly: 199 },
  pro: { monthly: 60, yearly: 599 },
  ultra: { monthly: 120, yearly: 999 },
};

/** INTERNAL daily consumption caps (USD per UTC day) per plan. This is a
 * consumption model, NOT credits and NOT a fixed public number: the caps are
 * never shown to users, never appear in any user-facing copy, and the app
 * never tells a user what their cap is — it only says today's usage is used
 * up and renews tomorrow. Gating is on actual USD consumed (spent_usd, one
 * $0.01 charge per metered operation), never on token counts.
 *
 * *** PLACEHOLDER CAPS — DO NOT TREAT AS FINAL ***
 * Hamza must confirm the final caps before launch. The database RPCs enforce
 * the same caps server-side (see supabase/migrations/*consumption_pricing*).
 * This map is the app-side source of truth for gating fallbacks only. */
export const PLAN_DAILY_USD_LIMITS: Record<"free" | Tier, number> = {
  free: 2, // PLACEHOLDER — confirm with Hamza
  plus: 10, // PLACEHOLDER — confirm with Hamza
  pro: 30, // PLACEHOLDER — confirm with Hamza
  ultra: 60, // PLACEHOLDER — confirm with Hamza
};

/** Internal daily USD consumption cap for a plan name; unknown/empty plans get the free-tier cap. */
export function dailyUsdLimitForPlan(plan: string | null | undefined): number {
  const key = (plan || "free").toLowerCase() as "free" | Tier;
  return PLAN_DAILY_USD_LIMITS[key] ?? PLAN_DAILY_USD_LIMITS.free;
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
