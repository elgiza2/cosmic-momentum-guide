import { describe, expect, it } from "vitest";
import { routineState, routineRecurrenceText } from "./routineStatus";
const now = Date.parse("2026-11-27T15:41:00Z");
const row = { active: true, lease_until: null, next_run_at: "2026-11-27T11:08:33Z" };
describe("routine state derived from persisted timestamps", () => {
  it("identifies an active past-due routine as overdue", () => {
    expect(routineState(row, now)).toBe("overdue");
  });
  it("shows a claimed routine as running, not overdue", () => {
    expect(routineState({ ...row, lease_until: "2026-11-27T15:49:00Z" }, now)).toBe("running");
  });
  it("preserves a manual pause even if a lease remains", () => {
    expect(routineState({ ...row, active: false, lease_until: "2026-11-27T15:49:00Z" }, now)).toBe("paused");
  });
  it("recognizes the next scheduled occurrence", () => {
    expect(routineState({ ...row, next_run_at: "2026-11-27T15:46:00Z" }, now)).toBe("scheduled");
  });
});
describe("routine recurrence text for list rows", () => {
  it("prints the weekday and time for a weekly routine", () => {
    expect(routineRecurrenceText({ interval_minutes: null, interval_hours: 168, schedule_anchor_at: "2026-12-12T08:00:00Z", next_run_at: "2026-12-12T08:00:00Z", time_zone: "Africa/Cairo" })).toBe("Every Saturday at 10:00 AM");
  });
  it("prints the time for a daily routine", () => {
    expect(routineRecurrenceText({ interval_minutes: null, interval_hours: 24, schedule_anchor_at: "2026-12-08T07:00:00Z", next_run_at: "2026-12-08T07:00:00Z", time_zone: "Africa/Cairo" })).toBe("Daily at 9:00 AM");
  });
  it("falls back to next_run_at when there is no anchor", () => {
    expect(routineRecurrenceText({ interval_minutes: null, interval_hours: 168, schedule_anchor_at: null, next_run_at: "2026-12-12T08:00:00Z", time_zone: "Africa/Cairo" })).toBe("Every Saturday at 10:00 AM");
  });
  it("prints minute intervals in plain words", () => {
    expect(routineRecurrenceText({ interval_minutes: 30 })).toBe("Every 30 minutes");
    expect(routineRecurrenceText({ interval_minutes: 60 })).toBe("Every hour");
    expect(routineRecurrenceText({ interval_minutes: 120 })).toBe("Every 2 hours");
  });
  it("returns empty text when no schedule can be derived", () => {
    expect(routineRecurrenceText({ interval_minutes: null, interval_hours: 24, schedule_anchor_at: null, next_run_at: null })).toBe("");
  });
});