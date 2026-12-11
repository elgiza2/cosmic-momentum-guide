/**
 * Meta Pixel funnel events (dataset 1474535754148962, Ceyo business
 * portfolio). The base pixel script lives in src/routes/__root.tsx and
 * fires PageView on every page; this helper fires the conversion events
 * the ad campaigns optimise on. Browser-only and fail-soft: if fbq is
 * blocked or absent, nothing happens and nothing throws.
 */

export type MetaFunnelEvent = "CompleteRegistration" | "StartTrial" | "Subscribe" | "Purchase";

type Fbq = (command: string, event: string, params?: Record<string, unknown>) => void;

const firedEvents = new Set<string>();

export function trackMetaEvent(
  event: MetaFunnelEvent,
  opts: {
    /** Stable id used for the once-per-browser guard (e.g. the user id). */
    dedupeKey?: string;
    value?: number;
    currency?: string;
    contentName?: string;
    /** Fire at most once per browser for this dedupeKey (registration, trial). */
    once?: boolean;
  } = {},
) {
  if (typeof window === "undefined") return;

  const guardKey = `megsy_fbq_${event}:${opts.dedupeKey || "session"}`;
  if (firedEvents.has(guardKey)) return;
  try {
    const store = opts.once ? window.localStorage : window.sessionStorage;
    if (store.getItem(guardKey) === "1") return;
    store.setItem(guardKey, "1");
  } catch {}
  firedEvents.add(guardKey);

  const params: Record<string, unknown> = {};
  if (typeof opts.value === "number" && Number.isFinite(opts.value)) params.value = opts.value;
  if (opts.currency) params.currency = opts.currency.toUpperCase();
  if (opts.contentName) params.content_name = opts.contentName;

  try {
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    fbq?.("track", event, params);
  } catch {}
}
