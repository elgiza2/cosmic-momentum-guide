import { describe, expect, it } from "vitest";
import { PLAY_CATALOG, playOfferPayload, playTwoMonthOfferPayload } from "./playCatalog";
describe("Play first-month subscription promotion", () => {
  it("charges half of the existing monthly prices for the first month", () => {
    expect(PLAY_CATALOG.filter(p => p.interval === "monthly").map(p => [p.introductoryUsd, p.recurringUsd])).toEqual([[10, 20], [30, 60], [60, 120]]);
  });
  it("discounts 50 percent for exactly one one-month phase", () => {
    const offer = playOfferPayload("ceyo_plus_monthly", ["US", "EG"]);
    expect(offer.phases).toEqual([{ duration: "P1M", recurrenceCount: 1, regionalConfigs: [{ regionCode: "US", relativeDiscount: 0.5 }, { regionCode: "EG", relativeDiscount: 0.5 }] }]);
  });
  it("leaves the annual subscription undiscounted", () => {
    expect(PLAY_CATALOG.find(p => p.productId === "ceyo_plus_yearly")?.recurringUsd).toBe(199);
    expect(() => playOfferPayload("ceyo_plus_yearly", ["US"])).toThrow();
  });
  it("requires a new subscriber to prevent repeated first-month discounts", () => {
    expect(playOfferPayload("ceyo_pro_monthly", ["US"]).targeting).toEqual({ acquisitionRule: { scope: { anySubscriptionInApp: {} } } });
  });
  it("new two-month offer charges 50% in month one and 40% in month two, then the base plan", () => {
    const offer = playTwoMonthOfferPayload("ceyo_pro_monthly", ["US"]);
    expect(offer.phases).toEqual([
      { duration: "P1M", recurrenceCount: 1, regionalConfigs: [{ regionCode: "US", relativeDiscount: 0.5 }] },
      { duration: "P1M", recurrenceCount: 1, regionalConfigs: [{ regionCode: "US", relativeDiscount: 0.4 }] },
    ]);
    expect(offer.offerId).not.toBe(playOfferPayload("ceyo_pro_monthly", ["US"]).offerId);
  });
});