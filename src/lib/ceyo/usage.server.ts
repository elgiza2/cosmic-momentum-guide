import { DAILY_LIMIT_MESSAGE, FREE_BOT_LIMIT, NO_ACCESS_MESSAGE, blockedMessage, isUsageExhausted } from "./usage";
import { dailyTokenLimitForPlan } from "@/lib/payments/plans";
import type { SupabaseClient } from "@supabase/supabase-js";
export type UsageStatus = { plan: string; isPaid: boolean; hasAccess: boolean; trialActive: boolean; trialUsed: boolean; tokensToday: number; tokenLimit: number; remainingUsd: number; stepUsd: number };
/** Owner-scoped read used by usage gates and entitlement-specific features. */
export async function getUsageStatus(db: SupabaseClient): Promise<UsageStatus> {
  const { data, error } = await db.rpc("agent_usage_status");
  if (error || !data || typeof data.isPaid !== "boolean" || typeof data.remainingUsd !== "number" || typeof data.stepUsd !== "number") throw new Error("Could not check usage. Please try again later.");
  const trialActive = data.trialActive === true;
  const plan = typeof data.plan === "string" && data.plan ? data.plan : "free";
  const tokensToday = typeof data.tokensToday === "number" ? data.tokensToday : 0;
  const tokenLimit = typeof data.tokenLimit === "number" && data.tokenLimit > 0 ? data.tokenLimit : dailyTokenLimitForPlan(plan);
  // Access is decided by the database, never the browser. The database still enforces
  // the old trial model until the operator updates its usage RPCs to the free tier;
  // trusting its hasAccess (not the legacy trial flags) means the free tier starts
  // working the moment those RPCs are updated, with no second code change.
  return { plan, isPaid: data.isPaid, hasAccess: data.isPaid || data.hasAccess === true, trialActive, trialUsed: data.trialUsed !== false, tokensToday, tokenLimit, remainingUsd: data.remainingUsd, stepUsd: data.stepUsd };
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
/** Count a model step's tokens toward the plan's daily limit (subscribers are ignored by the database).
 * The RPC name is legacy: the database still implements the trial model until the operator updates it. */
export async function recordDailyTokens(userId: string, tokens: number): Promise<void> {
  if (!Number.isFinite(tokens) || tokens <= 0) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.rpc("record_trial_tokens", { p_user: userId, p_tokens: Math.ceil(tokens) });
}
