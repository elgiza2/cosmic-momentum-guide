import { dailyUsdLimitForPlan, PLAN_DAILY_USD_LIMITS } from "@/lib/payments/plans";

export type UsageStatus = {
  plan: string; isPaid: boolean; hasAccess: boolean;
  /** Legacy fields still returned by the database usage RPCs until they are updated to the
   * consumption model; the app never gates on them anymore. */
  trialActive: boolean; trialEndsAt: string | null; trialUsed: boolean;
  /** USD consumed today — the consumption meter. Gating is on this, never on tokens. */
  spentUsd: number;
  /** Internal daily USD consumption cap for this plan. Never shown to users. */
  dailyUsdCap: number;
  /** Internal cap minus today's spend, floored at 0. Never shown to users. */
  remainingUsd: number;
  /** Cost of one metered operation ($0.01). */
  stepUsd: number;
};
/** Share of today's internal consumption cap already used, as a percentage.
 * The UI shows this percentage only — never a dollar amount, never a token count. */
export function usagePercent(status: UsageStatus): number {
  if (!Number.isFinite(status.dailyUsdCap) || status.dailyUsdCap <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round(status.spentUsd / status.dailyUsdCap * 100)));
}
/** Free tier: daily usage included, no card, one bot. Paid plans include more daily usage. */
export const FREE_DAILY_USD_CAP = PLAN_DAILY_USD_LIMITS.free;
/** Free plan includes exactly one bot; paid plans can add more. */
export const FREE_BOT_LIMIT = 1;
/** Internal daily USD consumption cap for a plan name (free tier when unknown). Re-exported for gating code. */
export const dailyLimitForPlan = dailyUsdLimitForPlan;
/** Today's usage is used up. Paid users can move to a higher plan for more daily usage; everyone's usage renews tomorrow. */
export const DAILY_LIMIT_MESSAGE = "You've used today's usage. It renews tomorrow — subscribe for more daily usage.";
/** An account with no access at all (fail-closed; the free plan normally always has access). */
export const NO_ACCESS_MESSAGE = "You're on the free plan: daily usage included, no card needed.";
const USAGE_MESSAGES: Record<string, string> = {
  [DAILY_LIMIT_MESSAGE]: "استخدمت استخدام النهارده كله. بيتجدد بكرة — اشترك لاستخدام يومي أكتر.",
  [NO_ACCESS_MESSAGE]: "انت على الباقة المجانية: استخدام يومي مشمول، من غير كارت.",
};
/** Trial-era messages the database may still return until its usage RPCs are updated;
 * they still count as usage exhaustion, but the app never shows them to users anymore. */
const LEGACY_USAGE_MESSAGES = ["Your 3-day free trial has ended", "Start your 3-day free trial", "1,000,000 free trial tokens"];
export function isUsageExhausted(message: string | null | undefined) { return Boolean(message && (Object.keys(USAGE_MESSAGES).some((m) => message.includes(m)) || LEGACY_USAGE_MESSAGES.some((m) => message.includes(m)))); }
/** The usage message to show the customer, in their language. */
export function usageMessageText(message: string, ar: boolean): string {
  const key = Object.keys(USAGE_MESSAGES).find((m) => message.includes(m)) ?? NO_ACCESS_MESSAGE;
  return ar ? USAGE_MESSAGES[key] : key;
}
/** Why a customer without access is blocked. */
export function blockedMessage(status: Pick<UsageStatus, "hasAccess" | "spentUsd" | "dailyUsdCap">): string {
  if (!status.hasAccess) return NO_ACCESS_MESSAGE;
  return status.spentUsd >= status.dailyUsdCap ? DAILY_LIMIT_MESSAGE : NO_ACCESS_MESSAGE;
}
