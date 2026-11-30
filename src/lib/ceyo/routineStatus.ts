export type RoutineState = "paused" | "running" | "overdue" | "scheduled";
export function routineState(row: { active: boolean; lease_until: string | null; next_run_at: string }, now = Date.now()): RoutineState {
  if (!row.active) return "paused";
  if (row.lease_until && Date.parse(row.lease_until) > now) return "running";
  return Date.parse(row.next_run_at) < now ? "overdue" : "scheduled";
}