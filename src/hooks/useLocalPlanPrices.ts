import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/legacyClient";
import { convertDisplayPrice, currencyForCountry } from "@/lib/payments/localPrices";
import { priceOf, type BillingInterval, type Tier } from "@/lib/payments/plans";
import { getAuthState } from "@/lib/authStore";
import { isPlayApp } from "@/lib/native/playBilling";

type Quote = { country: string; amount: number; currency: string; usd?: number; fullAmount?: number; fullUsd?: number; discountPercent?: number; approximate?: boolean };
async function quote(tier: Tier, interval: BillingInterval, signal: AbortSignal): Promise<Quote> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch("/api/billing", {
    method: "POST", signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` },
    body: JSON.stringify({ action: "quote", tier, interval, platform: isPlayApp() ? "google_play" : "web", tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "" }),
  });
  const result = await response.json();
  if (!response.ok || !Number.isFinite(result.amount) || !/^[A-Z]{3}$/.test(result.currency) || !/^[A-Z]{2}$/.test(result.country)) throw new Error("Local price is unavailable");
  return result;
}

export function useLocalPlanPrices(tier: Tier, hasYearly: boolean) {
  const owner = getAuthState().userId;
  const monthly = useQuery({ queryKey: ["plan-price", owner, tier, "monthly"], queryFn: ({ signal }) => quote(tier, "monthly", signal), staleTime: 60_000, retry: 1 });
  const yearly = useQuery({ queryKey: ["plan-price", owner, tier, "yearly"], queryFn: ({ signal }) => quote(tier, "yearly", signal), enabled: hasYearly, staleTime: 60_000, retry: 1 });
  const currency = monthly.data ? currencyForCountry(monthly.data.country) : null;
  const needsConversion = !!currency && currency !== monthly.data?.currency;
  const rates = useQuery({
    queryKey: ["display-exchange-rates", "USD"], enabled: needsConversion, staleTime: 15 * 60_000, retry: 1,
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/public/fx", { signal });
      const result = await response.json();
      if (!response.ok || result.base !== "USD" || !result.rates) throw new Error("Local price is unavailable");
      return result.rates as Record<string, number>;
    },
  });
  const local = (value: Quote | undefined) => {
    if (!value || !currency) return null;
    if (value.currency === currency) return value.amount;
    // Charges are in EGP through Kashier; other countries see an indicative local amount from the USD price.
    const usd = value.currency === "USD" ? value.amount : value.usd;
    if (typeof usd !== "number" || !Number.isFinite(usd)) return null;
    if (currency === "USD") return usd;
    if (!rates.data) return null;
    try { return convertDisplayPrice(usd, currency, rates.data); } catch { return null; }
  };
  const month = local(monthly.data), year = hasYearly ? local(yearly.data) : null;
  const error = monthly.isError || (hasYearly && yearly.isError) || (needsConversion && (rates.isError || (rates.isSuccess && month === null)));
  const fullMonthly = monthly.data ? local({ ...monthly.data, amount: monthly.data.fullAmount ?? monthly.data.amount, usd: monthly.data.fullUsd ?? monthly.data.usd ?? 0 }) : null;
  // B4: show the catalogue USD price immediately while the local quote loads
  // instead of "…/mo" with disabled buttons. The quote is still awaited
  // before checkout is enabled (ready stays false), and the fine print marks
  // the placeholder as approximate. Currency/region logic is unchanged.
  const loadingQuote = (monthly.isFetching || (hasYearly && yearly.isFetching) || rates.isFetching) && month === null;
  if (loadingQuote) {
    const m = priceOf(tier, "monthly"), y = hasYearly ? priceOf(tier, "yearly") : null;
    if (m !== null) return { monthly: m, fullMonthly: m, discountPercent: 0, yearly: y, currency: "USD", approximate: true, error: false, ready: false, retry: () => { void monthly.refetch(); if (hasYearly) void yearly.refetch(); if (needsConversion) void rates.refetch(); } };
  }
  // When the local quote or exchange rates fail, show the catalogue USD price instead of "…".
  const fallback = !monthly.isFetching && !rates.isFetching && (month === null || (hasYearly && year === null));
  if (fallback) {
    const m = priceOf(tier, "monthly"), y = hasYearly ? priceOf(tier, "yearly") : null;
    if (m !== null) return { monthly: m, fullMonthly: m, discountPercent: 0, yearly: y, currency: "USD", approximate: false, error: false, ready: !hasYearly || y !== null, retry: () => { void monthly.refetch(); if (hasYearly) void yearly.refetch(); if (needsConversion) void rates.refetch(); } };
  }
  // Yearly quote (or the FX rates it needs) still in flight after the monthly
  // price resolved: keep the catalogue yearly price as the placeholder instead
  // of "…/yr" when the user toggles to yearly in that window. Display only;
  // checkout stays disabled until the real quote arrives (ready: false).
  if (hasYearly && year === null && month !== null && (monthly.isFetching || yearly.isFetching || rates.isFetching)) {
    const y = priceOf(tier, "yearly");
    if (y !== null) return { monthly: month, fullMonthly, discountPercent: monthly.data?.discountPercent ?? 0, yearly: y, currency, approximate: true, error, ready: false, retry: () => { void monthly.refetch(); if (hasYearly) void yearly.refetch(); if (needsConversion) void rates.refetch(); } };
  }
  return { monthly: month, fullMonthly, discountPercent: monthly.data?.discountPercent ?? 0, yearly: year, currency, approximate: needsConversion || monthly.data?.approximate === true, error,
    ready: month !== null && (!hasYearly || year !== null),
    retry: () => { void monthly.refetch(); if (hasYearly) void yearly.refetch(); if (needsConversion) void rates.refetch(); },
  };
}