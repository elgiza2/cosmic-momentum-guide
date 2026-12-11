/**
 * Persistent per-conversation agent plans (`agent_plans` table).
 *
 * The loop keeps the plan in memory for the run; when the caller passes a
 * DB client plus owner + conversation, the plan is loaded at run start and
 * saved on every `update_plan`, so a long task survives across turns (and
 * page reloads) instead of restarting from an empty plan each reply.
 *
 * Fail-soft by design: the table is created through Lovable, so until that
 * schema lands — or if the DB is unreachable — load returns no plan and
 * save reports false, and the loop simply runs with its in-memory plan.
 * Neither function ever throws into the loop.
 *
 * The client is structural on purpose: `agent_plans` is not in the
 * generated Supabase types until Lovable regenerates them, and both the
 * owner-scoped chat client (RLS owner-only policies) and an admin client
 * (queries still filter `user_id` explicitly) satisfy this shape.
 */

/** Same cap the `update_plan` tool applies to a single plan write. */
export const PLAN_MAX_STEPS = 20;

export interface AgentPlanScope {
  userId: string;
  botId?: string | null;
  conversationId: string;
}

/** Minimal Supabase-client shape this module needs. */
export interface AgentPlanDb {
  from: (table: string) => any;
}

/** Stored steps are untrusted JSON: keep strings only, bounded like the tool. */
export function normalizePlanSteps(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((step) => (typeof step === "string" ? step : String(step ?? "")))
    .filter((step) => step.trim().length > 0)
    .slice(0, PLAN_MAX_STEPS);
}

/** Saved plan steps for this conversation, or [] when none/unavailable. */
export async function loadAgentPlan(db: AgentPlanDb, scope: AgentPlanScope): Promise<string[]> {
  try {
    const { data, error } = await db
      .from("agent_plans")
      .select("steps")
      .eq("user_id", scope.userId)
      .eq("conversation_id", scope.conversationId)
      .maybeSingle();
    if (error || !data) return [];
    return normalizePlanSteps((data as { steps?: unknown }).steps);
  } catch {
    return [];
  }
}

/** Upsert the plan for this conversation. False when it could not be saved. */
export async function saveAgentPlan(db: AgentPlanDb, scope: AgentPlanScope, steps: string[]): Promise<boolean> {
  try {
    const { error } = await db.from("agent_plans").upsert(
      {
        user_id: scope.userId,
        bot_id: scope.botId ?? null,
        conversation_id: scope.conversationId,
        steps: normalizePlanSteps(steps),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,conversation_id" },
    );
    return !error;
  } catch {
    return false;
  }
}
