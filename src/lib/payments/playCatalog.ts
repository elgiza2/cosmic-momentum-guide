import { priceOf, playProductId, playGiftProductId, type Tier, type BillingInterval } from "./plans";

export const PLAY_FIRST_MONTH_OFFER = {
  offerId: "first-month-half", basePlanId: "monthly", duration: "P1M",
  recurrenceCount: 1, relativeDiscount: 0.5,
} as const;

/** New offer, never overwrites existing subscribers' accepted terms. */
export const PLAY_TWO_MONTH_OFFER_ID = "first-two-months";
export function playTwoMonthOfferPayload(productId: string, regions: string[]) {
  const first = playOfferPayload(productId, regions);
  return { ...first, offerId: PLAY_TWO_MONTH_OFFER_ID, phases: [
    ...first.phases,
    { duration: "P1M", recurrenceCount: 1, regionalConfigs: regions.map(regionCode => ({ regionCode, relativeDiscount: 0.4 })) },
  ] };
}

export const PLAY_CATALOG = ([
  ["plus", "monthly", "Ceyo Plus"], ["plus", "yearly", "Ceyo Plus Annual"],
  ["pro", "monthly", "Ceyo Pro"], ["pro", "yearly", "Ceyo Pro Annual"],
  ["ultra", "monthly", "Ceyo Ultra"], ["ultra", "yearly", "Ceyo Ultra Annual"],
] as const).map(([tier, interval, title]) => ({
  tier: tier as Tier, interval: interval as BillingInterval, title,
  productId: playProductId(tier, interval), basePlanId: interval,
  billingPeriodDuration: interval === "monthly" ? "P1M" : "P1Y",
  recurringUsd: priceOf(tier, interval) ?? 0,
  introductoryUsd: interval === "monthly" ? (priceOf(tier, interval) ?? 0) * 0.5 : null,
}));

export function playOfferPayload(productId: string, regions: string[]) {
  if (!PLAY_CATALOG.some(p => p.productId === productId && p.interval === "monthly")) throw new Error("No monthly introductory offer for this product");
  if (!regions.length) throw new Error("Offer regions required");
  return {
    packageName: "si.ceyo.app", productId, basePlanId: PLAY_FIRST_MONTH_OFFER.basePlanId,
    offerId: PLAY_FIRST_MONTH_OFFER.offerId,
    targeting: { acquisitionRule: { scope: { anySubscriptionInApp: {} } } },
    regionalConfigs: regions.map(regionCode => ({ regionCode, newSubscriberAvailability: true })),
    phases: [{ duration: "P1M", recurrenceCount: 1,
      regionalConfigs: regions.map(regionCode => ({ regionCode, relativeDiscount: 0.5 })),
    }],
  };
}
/** 3-day free trial for new subscribers; Google Play collects the payment method and auto-charges when it ends. */
export const PLAY_FREE_TRIAL_OFFER = { offerId: "free-trial-3d", duration: "P3D" } as const;

export function playTrialOfferPayload(productId: string, regions: string[]) {
  const product = PLAY_CATALOG.find(p => p.productId === productId);
  if (!product) throw new Error("Unknown Play product");
  if (!regions.length) throw new Error("Offer regions required");
  return {
    packageName: "si.ceyo.app", productId, basePlanId: product.basePlanId,
    offerId: PLAY_FREE_TRIAL_OFFER.offerId,
    targeting: { acquisitionRule: { scope: { anySubscriptionInApp: {} } } },
    regionalConfigs: regions.map(regionCode => ({ regionCode, newSubscriberAvailability: true }),),
    phases: [{ duration: PLAY_FREE_TRIAL_OFFER.duration, recurrenceCount: 1,
      regionalConfigs: regions.map(regionCode => ({ regionCode, free: {} })),
    }],
  };
}

/** One-time gift card products for Play Console: one per plan and length, at the plan's own price. */
export const PLAY_GIFT_CATALOG = PLAY_CATALOG.map((p) => ({
  tier: p.tier, interval: p.interval, title: `${p.title} gift card`,
  productId: playGiftProductId(p.tier, p.interval), usd: p.recurringUsd,
}));
