import { dailyTokenLimitForPlan, PLAN_DAILY_TOKEN_LIMITS } from "@/lib/payments/plans";

export type UsageStatus = {
  plan: string; isPaid: boolean; hasAccess: boolean;
  /** Legacy fields still returned by the database usage RPCs until they are updated to the
   * free-tier model; the app never gates on them anymore. */
  trialActive: boolean; trialEndsAt: string | null; trialUsed: boolean;
  tokensToday: number; tokenLimit: number;
  allowanceUsd: number; spentUsd: number; remainingUsd: number; stepUsd: number;
};
export function usagePercent(status: UsageStatus): number {
  if (!Number.isFinite(status.allowanceUsd) || status.allowanceUsd <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round(status.spentUsd / status.allowanceUsd * 100)));
}
/** Free tier: 50,000 tokens per UTC day, no card, one bot. Paid plans raise the daily cap. */
export const FREE_DAILY_TOKEN_LIMIT = PLAN_DAILY_TOKEN_LIMITS.free;
/** Free plan includes exactly one bot; paid plans can add more. */
export const FREE_BOT_LIMIT = 1;
/** Daily token cap for a plan name (free tier when unknown). Re-exported for gating code. */
export const dailyLimitForPlan = dailyTokenLimitForPlan;
/** Today's token cap is used up. Paid users can move to a higher plan; everyone's cap renews tomorrow. */
export const DAILY_LIMIT_MESSAGE = "You've used today's tokens. Your limit renews tomorrow — subscribe for a higher daily limit.";
/** An account with no access at all (fail-closed; the free plan normally always has access). */
export const NO_ACCESS_MESSAGE = "You're on the free plan: 50,000 tokens a day, no card needed.";
const USAGE_MESSAGES: Record<string, string> = {
  [DAILY_LIMIT_MESSAGE]: "استخدمت توكنات النهارده كلها. الحد بيتجدد بكرة — اشترك لحد يومي أعلى.",
  [NO_ACCESS_MESSAGE]: "انت على الباقة المجانية: 50,000 توكن في اليوم، من غير كارت.",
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
export function blockedMessage(status: Pick<UsageStatus, "hasAccess" | "tokensToday" | "tokenLimit">): string {
  if (!status.hasAccess) return NO_ACCESS_MESSAGE;
  return status.tokensToday >= status.tokenLimit ? DAILY_LIMIT_MESSAGE : NO_ACCESS_MESSAGE;
}
