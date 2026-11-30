/** Browser-safe plan prices (USD). The server prices every order from here, never from the browser. */
export type Tier = "plus" | "pro" | "ultra";
export type BillingInterval = "monthly" | "yearly";

export const PLAN_PRICES: Record<Tier, Partial<Record<BillingInterval, number>>> = {
  plus: { monthly: 20, yearly: 199 },
  pro: { monthly: 60, yearly: 599 },
  ultra: { monthly: 120, yearly: 999 },
};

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
