import { DAILY_LIMIT_MESSAGE, FREE_BOT_LIMIT, NO_ACCESS_MESSAGE, blockedMessage, isUsageExhausted } from "./usage";
import { dailyUsdLimitForPlan } from "@/lib/payments/plans";
import type { SupabaseClient } from "@supabase/supabase-js";
export type UsageStatus = { plan: string; isPaid: boolean; hasAccess: boolean; trialActive: boolean; trialUsed: boolean; spentUsd: number; dailyUsdCap: number; remainingUsd: number; stepUsd: number };
/** Owner-scoped read used by usage gates and entitlement-specific features. */
export async function getUsageStatus(db: SupabaseClient): Promise<UsageStatus> {
  const { data, error } = await db.rpc("agent_usage_status");
  if (error || !data || typeof data.isPaid !== "boolean") throw new Error("Could not check usage. Please try again later.");
  const trialActive = data.trialActive === true;
  const plan = typeof data.plan === "string" && data.plan ? data.plan : "free";
  // Consumption model: gating is on USD consumed today against the plan's
  // internal daily USD cap. The app-side map is only a fallback until the
  // database RPCs are updated to the consumption model.
  const dailyUsdCap = typeof data.dailyUsdCap === "number" && data.dailyUsdCap > 0 ? data.dailyUsdCap : typeof data.allowanceUsd === "number" && data.allowanceUsd > 0 ? data.allowanceUsd : dailyUsdLimitForPlan(plan);
  const spentUsd = typeof data.spentUsd === "number" ? data.spentUsd : 0;
  const remainingUsd = typeof data.remainingUsd === "number" ? data.remainingUsd : Math.max(0, dailyUsdCap - spentUsd);
  const stepUsd = typeof data.stepUsd === "number" && data.stepUsd > 0 ? data.stepUsd : 0.01;
  // Access is decided by the database, never the browser. The database still enforces
  // the old trial model until the operator updates its usage RPCs to the consumption
  // model; trusting its hasAccess means the new model starts working the moment those
  // RPCs are updated, with no second code change.
  return { plan, isPaid: data.isPaid, hasAccess: data.hasAccess === true, trialActive, trialUsed: data.trialUsed !== false, spentUsd, dailyUsdCap, remainingUsd, stepUsd };
}
/** Free plan includes one bot; paid plans can add more. Enforced before creating a bot,
 * team or group. Free users who already have several bots keep them — they just cannot
 * create more. Uses the caller's owner-scoped client, like every other usage check. */
export async function assertBotSlotAvailable(db: SupabaseClient, userId: string): Promise<void> {
  const status = await getUsageStatus(db);
  if (status.isPaid) return;
  const { count, error } = await db.from("bots").select("id", { count: "exact", head: true }).eq("owner_id", userId);
  if (error) throw new Error("Could not check your bots. Please try again later.");
  if ((count ?? 0) >= FREE_BOT_LIMIT) throw new Error("The free plan includes one bot. Subscribe to add more bots.");
}
/** Owner-scoped read, also used before issuing provider access tokens. */
export async function checkUsageAvailable(db: SupabaseClient): Promise<void> {
  const data = await getUsageStatus(db);
  if (!data.hasAccess) throw new Error(blockedMessage(data));
}
export function usageFailure(error: unknown): Response {
  const message = error instanceof Error ? error.message : "Could not check usage. Please try again later.";
  return Response.json({ error: message, code: isUsageExhausted(message) ? "balance_exhausted" : "usage_unavailable" }, { status: isUsageExhausted(message) ? 402 : 503, headers: { "Cache-Control": "no-store" } });
}
/** Called only with an authenticated caller or a verified persisted job owner. */
export async function chargeUsage(userId: string, operationKey: string): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("charge_agent_usage", { p_user_id: userId, p_operation_key: operationKey });
  if (error) throw new Error("Could not check usage. Please try again later.");
  if (!data || typeof data !== "object" || Array.isArray(data) || !("ok" in data)) throw new Error("Could not check usage. Please try again later.");
  if (data.ok !== true) {
    const code = (data as { code?: string }).code;
    throw new Error(code === "daily_limit" ? DAILY_LIMIT_MESSAGE : NO_ACCESS_MESSAGE);
  }
}
/** Record a model step's tokens toward today's internal cost accounting (the database
 * keeps the token counter for analytics only). Gating is on USD consumed, not tokens:
 * chargeUsage above is what enforces the daily consumption cap. The RPC name is legacy. */
export async function recordDailyTokens(userId: string, tokens: number): Promise<void> {
  if (!Number.isFinite(tokens) || tokens <= 0) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.rpc("record_trial_tokens", { p_user: userId, p_tokens: Math.ceil(tokens) });
}
