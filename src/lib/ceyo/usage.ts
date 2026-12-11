import { dailyTokenLimitForPlan, PLAN_DAILY_TOKEN_LIMITS } from "@/lib/payments/plans";

export type UsageStatus = {
  plan: string; isPaid: boolean; hasAccess: boolean;
  /** 7-day Plus trial state, returned by the database usage RPCs. `trialUsed`
   * means the one lifetime trial was already consumed; `trialEnded` is true only
   * after that trial expired/cancelled without converting. */
  trialActive: boolean; trialEndsAt: string | null; trialUsed: boolean;
  trialEligible?: boolean; trialEnded?: boolean;
  tokensToday: number; tokenLimit: number;
  allowanceUsd: number; spentUsd: number; remainingUsd: number; stepUsd: number;
};
export function usagePercent(status: UsageStatus): number {
  if (!Number.isFinite(status.allowanceUsd) || status.allowanceUsd <= 0) return 100;
  if (!Number.isFinite(status.spentUsd)) return 0; // no spend recorded yet; unknown spend must not render as NaN
  return Math.max(0, Math.min(100, Math.round(status.spentUsd / status.allowanceUsd * 100)));
}
/** Whole days left in the trial (ceil), or null when there is no valid end date. */
export function trialDaysLeft(trialEndsAt: string | null | undefined, now = Date.now()): number | null {
  if (!trialEndsAt) return null;
  const end = new Date(trialEndsAt).getTime();
  if (!Number.isFinite(end)) return null;
  return Math.max(0, Math.ceil((end - now) / 86_400_000));
}
/** Free tier: 50,000 tokens per UTC day, no card, one bot. Paid plans raise the daily cap. */
export const FREE_DAILY_TOKEN_LIMIT = PLAN_DAILY_TOKEN_LIMITS.free;
/** Free plan includes exactly one bot; paid plans (and the Plus trial) can add more. */
export const FREE_BOT_LIMIT = 1;
/** Daily token cap for a plan name (free tier when unknown). Re-exported for gating code. */
export const dailyLimitForPlan = dailyTokenLimitForPlan;
/** Today's token cap is used up. Paid users can move to a higher plan; everyone's cap renews tomorrow. */
export const DAILY_LIMIT_MESSAGE = "You've used today's tokens. Your limit renews tomorrow — subscribe for a higher daily limit.";
/** An account with no access at all (fail-closed; the free plan normally always has access). */
export const NO_ACCESS_MESSAGE = "You're on the free plan: 50,000 tokens a day, no card needed.";
/** The 7-day Plus trial ended without subscribing; the account is back on free. */
export const TRIAL_ENDED_MESSAGE = "Your 7-day free Plus trial has ended. Subscribe to keep Plus, or continue on the free plan.";
const USAGE_MESSAGES: Record<string, string> = {
  [DAILY_LIMIT_MESSAGE]: "استخدمت توكنات النهارده كلها. الحد بيتجدد بكرة — اشترك لحد يومي أعلى.",
  [NO_ACCESS_MESSAGE]: "انت على الباقة المجانية: 50,000 توكن في اليوم، من غير كارت.",
  [TRIAL_ENDED_MESSAGE]: "تجربة Plus المجانية لمدة 7 أيام خلصت. اشترك عشان تكمل على Plus، أو كمّل على الباقة المجانية.",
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
export function blockedMessage(status: Pick<UsageStatus, "hasAccess" | "tokensToday" | "tokenLimit"> & Partial<Pick<UsageStatus, "trialActive" | "trialEnded">>): string {
  if (!status.hasAccess) return status.trialEnded && !status.trialActive ? TRIAL_ENDED_MESSAGE : NO_ACCESS_MESSAGE;
  return status.tokensToday >= status.tokenLimit ? DAILY_LIMIT_MESSAGE : NO_ACCESS_MESSAGE;
}
