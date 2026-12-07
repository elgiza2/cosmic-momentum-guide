export type RoutineState = "paused" | "running" | "overdue" | "scheduled";
export function routineState(row: { active: boolean; lease_until: string | null; next_run_at: string }, now = Date.now()): RoutineState {
  if (!row.active) return "paused";
  if (row.lease_until && Date.parse(row.lease_until) > now) return "running";
  return Date.parse(row.next_run_at) < now ? "overdue" : "scheduled";
}

/** Plain-language recurrence rule for a routine row, from the stored interval
 *  and schedule anchor. The goal text itself must not carry the schedule
 *  (routine goals are exactly 6 words), so without this a weekly routine
 *  shows no "every Saturday" anywhere. Returns "" when nothing is derivable. */
export function routineRecurrenceText(row: { interval_minutes?: number | null; interval_hours?: number | null; schedule_anchor_at?: string | null; next_run_at?: string | null; time_zone?: string | null }): string {
  if (row.interval_minutes) {
    const n = row.interval_minutes;
    if (n % 60 === 0) return n === 60 ? "Every hour" : `Every ${n / 60} hours`;
    return `Every ${n} minutes`;
  }
  const anchor = row.schedule_anchor_at || row.next_run_at;
  if (!anchor) return "";
  const at = new Date(anchor);
  if (Number.isNaN(at.getTime())) return "";
  const tz = row.time_zone || undefined;
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", ...(tz ? { timeZone: tz } : {}) }).format(at);
  if (row.interval_hours === 168) {
    const day = new Intl.DateTimeFormat("en-US", { weekday: "long", ...(tz ? { timeZone: tz } : {}) }).format(at);
    return `Every ${day} at ${time}`;
  }
  if (row.interval_hours === 24) return `Daily at ${time}`;
  return "";
}