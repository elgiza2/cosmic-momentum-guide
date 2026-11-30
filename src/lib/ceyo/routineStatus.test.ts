import { describe, expect, it } from "vitest";
import { routineState } from "./routineStatus";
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