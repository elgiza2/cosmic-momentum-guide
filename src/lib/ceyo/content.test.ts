import { describe, it, expect } from "vitest";
import { routineInput, libraryNameInput, nextRoutineRun, nextMinuteRoutineRun, nextAnchoredRun, validateVaultDetail, readTextAttachment } from "./content";
describe("resource rules", () => {
  const validRoutine = { title: "Check my daily messages", goal: "Check all my new Telegram messages", interval_minutes: 5 };
  it("reads actual text file bytes, not just a filename", async () => {
    expect((await readTextAttachment(new File(["amount,125.5"], "invoice.csv"))).content).toBe("amount,125.5");
  });
  it("rejects unsupported image analysis instead of claiming it read an image", async () => {
    await expect(readTextAttachment(new File(["image"], "photo.png"))).rejects.toThrow();
  });
  it("accepts only four card digits", () => { expect(validateVaultDetail("card", "1234")).toBe("1234"); expect(() => validateVaultDetail("card", "4111111111111111")).toThrow(); });
  it("schedules daily routines exactly 24 hours later", () => { expect(nextRoutineRun(24, new Date("2026-11-07T03:00:00Z"))).toBe("2026-11-08T03:00:00.000Z"); });
  it("schedules weekly routines exactly 168 hours later", () => { expect(nextRoutineRun(168, new Date("2026-11-07T03:00:00Z"))).toBe("2026-11-14T03:00:00.000Z"); });
  it("rejects unsupported schedules", () => { expect(routineInput.safeParse({ ...validRoutine, interval_hours: 1 }).success).toBe(false); });
  it("runs a five-minute routine exactly five minutes later", () => { expect(nextMinuteRoutineRun(5, new Date("2026-11-11T17:00:00Z"))).toBe("2026-11-11T17:05:00.000Z"); });
  it("accepts a five-minute routine without an hours field", () => { expect(routineInput.parse(validRoutine).interval_minutes).toBe(5); });
  it("requires exactly four words in every new routine title", () => {
    expect(routineInput.safeParse(validRoutine).success).toBe(true);
    expect(routineInput.safeParse({ ...validRoutine, title: "Check daily messages" }).success).toBe(false);
    expect(routineInput.safeParse({ ...validRoutine, title: "Check all my daily messages" }).success).toBe(false);
  });
  it("requires exactly six words in every new routine description", () => {
    expect(routineInput.safeParse({ ...validRoutine, goal: "Check my new Telegram messages" }).success).toBe(false);
    expect(routineInput.safeParse({ ...validRoutine, goal: "Check all of my new Telegram messages" }).success).toBe(false);
  });
  it("requires exactly three words in every AI-saved file name", () => {
    expect(libraryNameInput.safeParse("Wedding checklist reminder").success).toBe(true);
    expect(libraryNameInput.safeParse("My file").success).toBe(false);
    expect(libraryNameInput.safeParse("site:Today — To-do list").success).toBe(false);
  });
  it("rejects intervals shorter than five minutes", () => { expect(() => nextMinuteRoutineRun(4)).toThrow(); });
});
import { firstRoutineRun } from "./content";
describe("routine clock times", () => {
  it("runs daily at 09:00 Cairo time, not now + 24h", () => {
    // 19:46 Cairo (UTC+2) on 30 Nov → next 09:00 Cairo is 1 Dec 07:00 UTC
    expect(firstRoutineRun({ hours: 24, timeOfDay: "09:00", timeZone: "Africa/Cairo" }, new Date("2026-11-30T17:46:00Z"))).toBe("2026-12-01T07:00:00.000Z");
  });
  it("runs weekly on Saturday 10:00", () => {
    // Sun 29 Nov 2026 → Sat 5 Dec 10:00 Cairo = 08:00 UTC
    expect(firstRoutineRun({ hours: 168, timeOfDay: "10:00", dayOfWeek: 6, timeZone: "Africa/Cairo" }, new Date("2026-11-29T19:00:00Z"))).toBe("2026-12-05T08:00:00.000Z");
  });
  it("keeps the original clock time after a late run", () => {
    expect(nextRoutineRun(24, new Date("2026-12-01T07:20:00Z"), "2026-12-01T07:00:00Z")).toBe("2026-12-02T07:00:00.000Z");
  });
});

describe("routine anchor", () => {
  it("keeps the chosen daily time after an early instant trigger", () => {
    const anchor = "2026-11-30T07:00:00.000Z";
    expect(nextAnchoredRun(24, anchor, new Date("2026-11-29T15:30:00Z"))).toBe("2026-11-30T07:00:00.000Z");
    expect(nextAnchoredRun(24, anchor, new Date("2026-12-03T07:00:00Z"))).toBe("2026-12-04T07:00:00.000Z");
    expect(nextAnchoredRun(168, anchor, new Date("2026-12-01T00:00:00Z"))).toBe("2026-12-07T07:00:00.000Z");
  });
});
