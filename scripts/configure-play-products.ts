/** Operator-only. Dry run by default; --apply creates drafts, --activate makes them purchasable. */
import { SignJWT, importPKCS8 } from "jose";
import { PLAY_CATALOG, playOfferPayload, playTrialOfferPayload, playTwoMonthOfferPayload, PLAY_TWO_MONTH_OFFER_ID } from "../src/lib/payments/playCatalog";

const apply = process.argv.includes("--apply");
const activate = process.argv.includes("--activate");
const trialOnly = process.argv.includes("--trial");
const twoMonths = process.argv.includes("--two-months");
if (trialOnly && twoMonths) throw new Error("Choose one offer setup at a time");
if (!apply) {
  console.log(JSON.stringify({ packageName: "si.ceyo.app", products: PLAY_CATALOG, offers: trialOnly ? PLAY_CATALOG.map(p => playTrialOfferPayload(p.productId, ["US"])) : PLAY_CATALOG.filter(p => p.interval === "monthly").map(p => twoMonths ? playTwoMonthOfferPayload(p.productId, ["US"]) : playOfferPayload(p.productId, ["US"])) }, null, 2));
} else {
  const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT;
  if (!raw) throw new Error("GOOGLE_PLAY_SERVICE_ACCOUNT must be supplied securely; no products changed.");
  const sa = JSON.parse(raw);
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/androidpublisher" })
    .setProtectedHeader({ alg: "RS256" }).setIssuer(sa.client_email).setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt().setExpirationTime("1h").sign(await importPKCS8(sa.private_key, "RS256"));
  const login = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }) });
  if (!login.ok) throw new Error("Google operator authorization failed");
  const { access_token } = await login.json();
  if (!access_token) throw new Error("Google operator authorization unavailable");
  const root = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications/si.ceyo.app";
  async function request(path: string, method = "GET", body?: unknown) {
    const res = await fetch(root + path, { method, headers: { authorization: `Bearer ${access_token}`, "content-type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (res.status === 404 && method === "GET") return null;
    if (!res.ok) throw new Error(`Play configuration request failed (${res.status}); partial changes may exist. Re-run safely after correcting permissions/configuration.`);
    return res.json();
  }
  for (const p of PLAY_CATALOG) {
    if (twoMonths && p.interval !== "monthly") continue;
    const path = `/subscriptions/${p.productId}`;
    let subscription = await request(path);
    if ((trialOnly || twoMonths) && !subscription) throw new Error(`Offer requires an existing product ${p.productId}; no new product or price created.`);
    if (!subscription) {
      const prices = await request("/pricing:convertRegionPrices", "POST", { price: { currencyCode: "USD", units: String(p.recurringUsd), nanos: 0 } });
      const regionalConfigs = Object.entries(prices.convertedRegionPrices).map(([regionCode, row]: [string, any]) => ({ regionCode, price: row.price, newSubscriberAvailability: true }));
      subscription = await request(`/subscriptions?${new URLSearchParams({ productId: p.productId, "regionsVersion.version": prices.regionVersion.version })}`, "POST", {
        packageName: "si.ceyo.app", productId: p.productId,
        listings: [{ languageCode: "en-US", title: p.title, description: p.interval === "monthly" ? "Auto-renewing monthly subscription. Eligible new subscribers get 50% off the first month, then regular pricing." : "Auto-renewing annual subscription. Billed yearly at the regular price." }],
        basePlans: [{ basePlanId: p.basePlanId, autoRenewingBasePlanType: { billingPeriodDuration: p.billingPeriodDuration, resubscribeState: "RESUBSCRIBE_STATE_ACTIVE" }, regionalConfigs }],
      });
    }
    const base = subscription.basePlans?.find((b: any) => b.basePlanId === p.basePlanId);
    if (!base || base.autoRenewingBasePlanType?.billingPeriodDuration !== p.billingPeriodDuration) throw new Error(`Existing product ${p.productId} does not match the expected recurring plan; not overwritten.`);
    if (twoMonths) {
      if (base.state !== "ACTIVE") throw new Error(`Offer requires an active base plan for ${p.productId}; not changed.`);
      const offerPath = `${path}/basePlans/monthly/offers/${PLAY_TWO_MONTH_OFFER_ID}`;
      let offer = await request(offerPath);
      const regions = base.regionalConfigs.filter((r: any) => r.newSubscriberAvailability).map((r: any) => r.regionCode);
      if (!offer) {
        const prices = await request("/pricing:convertRegionPrices", "POST", { price: { currencyCode: "USD", units: "1", nanos: 0 } });
        offer = await request(`${path}/basePlans/monthly/offers?${new URLSearchParams({ offerId: PLAY_TWO_MONTH_OFFER_ID, "regionsVersion.version": prices.regionVersion.version })}`, "POST", playTwoMonthOfferPayload(p.productId, regions));
      }
      if (offer.phases?.length !== 2 || !offer.phases.every((phase: any, index: number) => phase.duration === "P1M" && phase.recurrenceCount === 1 && phase.regionalConfigs?.length && phase.regionalConfigs.every((r: any) => r.relativeDiscount === (index === 0 ? 0.5 : 0.4))) || !offer.targeting?.acquisitionRule?.scope?.anySubscriptionInApp) throw new Error(`Existing two-month offer ${p.productId} differs; not overwritten.`);
      if (activate && offer.state !== "ACTIVE") await request(`${offerPath}:activate`, "POST", {});
      const verified = await request(offerPath);
      if (activate && verified?.state !== "ACTIVE") throw new Error(`Offer activation read-back failed for ${p.productId}`);
      console.log(`${p.productId}: two-month offer ${verified.state}; existing products and offers unchanged`);
      continue;
    }
    if (trialOnly) {
      if (base.state !== "ACTIVE") throw new Error(`Trial requires an already active base plan for ${p.productId}; not changed.`);
      const offerPath = `${path}/basePlans/${p.basePlanId}/offers/free-trial-3d`;
      let offer = await request(offerPath);
      const regions = base.regionalConfigs.filter((r: any) => r.newSubscriberAvailability).map((r: any) => r.regionCode);
      if (!offer) {
        const prices = await request("/pricing:convertRegionPrices", "POST", { price: { currencyCode: "USD", units: "1", nanos: 0 } });
        offer = await request(`${path}/basePlans/${p.basePlanId}/offers?${new URLSearchParams({ offerId: "free-trial-3d", "regionsVersion.version": prices.regionVersion.version })}`, "POST", playTrialOfferPayload(p.productId, regions));
      }
      if (offer.phases?.length !== 1 || offer.phases[0].duration !== "P3D" || offer.phases[0].recurrenceCount !== 1 || !offer.phases[0].regionalConfigs?.length || !offer.phases[0].regionalConfigs.every((r: any) => r.free && typeof r.free === "object") || !offer.targeting?.acquisitionRule?.scope?.anySubscriptionInApp) throw new Error(`Existing trial ${p.productId} differs; not activated.`);
      if (activate && offer.state !== "ACTIVE") await request(`${offerPath}:activate`, "POST", {});
      const verified = await request(offerPath);
      if (activate && verified?.state !== "ACTIVE") throw new Error(`Trial activation read-back failed for ${p.productId}.`);
      console.log(`${p.productId}: trial ${verified.state} / P3D; existing prices unchanged`);
      continue;
    }
    if (activate && base.state !== "ACTIVE") await request(`${path}/basePlans/${p.basePlanId}:activate`, "POST", {});
    if (p.interval === "monthly") {
      const offerPath = `${path}/basePlans/monthly/offers/first-month-half`;
      let offer = await request(offerPath);
      const regions = base.regionalConfigs.filter((r: any) => r.newSubscriberAvailability).map((r: any) => r.regionCode);
      if (!offer) {
        const prices = await request("/pricing:convertRegionPrices", "POST", { price: { currencyCode: "USD", units: String(p.recurringUsd), nanos: 0 } });
        offer = await request(`${path}/basePlans/monthly/offers?${new URLSearchParams({ offerId: "first-month-half", "regionsVersion.version": prices.regionVersion.version })}`, "POST", playOfferPayload(p.productId, regions));
      }
      if (offer.phases?.length !== 1 || offer.phases[0].duration !== "P1M" || offer.phases[0].recurrenceCount !== 1 || !offer.phases[0].regionalConfigs.every((r: any) => r.relativeDiscount === 0.5) || !offer.targeting?.acquisitionRule?.scope?.anySubscriptionInApp) throw new Error(`Existing offer ${p.productId} differs from the first-month rule; not activated.`);
      if (activate && offer.state !== "ACTIVE") await request(`${offerPath}:activate`, "POST", {});
    }
    console.log(`${p.productId}: ${activate ? "active configuration verified" : "draft configuration prepared"}`);
  }
}