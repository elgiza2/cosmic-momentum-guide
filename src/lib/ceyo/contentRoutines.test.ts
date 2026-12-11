import { describe, expect, it } from "vitest";
import {
  extractScheduleFromText, firstRoutineRun, libraryNameInput, nextAnchoredRun,
  nextMinuteRoutineRun, nextRoutineRun, rederiveRoutineFirstRun, routineGoalInput,
  routineInput, routineScheduleInput, routineScheduleMismatch, routineTitleInput,
  routineWordCount, validTimeZone, validateVaultDetail,
} from "./content";

/**
 * Tests for the routine / library / vault logic that the live browser tests
 * verified by hand: creating routines (4-word title, 6-word goal), library
 * file names (3 words), vault details, routine run times in the user's
 * time zone, and schedule extraction from free text (English + Arabic).
 */

describe("routineWordCount", () => {
  it("counts words separated by spaces", () => {
    expect(routineWordCount("one two three four")).toBe(4);
    expect(routineWordCount("one")).toBe(1);
  });
  it("ignores leading, trailing and repeated whitespace", () => {
    expect(routineWordCount("  one   two  three ")).toBe(3);
    expect(routineWordCount("one\ttwo\nthree")).toBe(3);
  });
  it("returns 0 for empty or whitespace-only input", () => {
    expect(routineWordCount("")).toBe(0);
    expect(routineWordCount("   ")).toBe(0);
  });
  it("counts Arabic words", () => {
    expect(routineWordCount("صباح الخير يا صديقي")).toBe(4);
  });
});

describe("routineTitleInput (exactly 4 words)", () => {
  it("accepts a 4-word title", () => {
    expect(routineTitleInput.parse("Morning news briefing please")).toBe("Morning news briefing please");
  });
  it("rejects a 3-word title", () => {
    expect(() => routineTitleInput.parse("Morning news briefing")).toThrow("Routine title must be exactly 4 words");
  });
  it("rejects a 5-word title", () => {
    expect(() => routineTitleInput.parse("Morning news briefing please now")).toThrow("Routine title must be exactly 4 words");
  });
  it("rejects an empty title", () => {
    expect(() => routineTitleInput.parse("")).toThrow();
  });
  it("trims before counting", () => {
    expect(routineTitleInput.parse("  Morning news briefing please  ")).toBe("Morning news briefing please");
  });
  it("rejects a title over 100 characters", () => {
    expect(() => routineTitleInput.parse("word ".repeat(30).trim())).toThrow();
  });
});

describe("routineGoalInput (exactly 6 words)", () => {
  it("accepts a 6-word goal", () => {
    expect(routineGoalInput.parse("Send me the top headlines daily")).toBe("Send me the top headlines daily");
  });
  it("rejects a 5-word goal", () => {
    expect(() => routineGoalInput.parse("Send me the top headlines")).toThrow("Routine description must be exactly 6 words");
  });
  it("rejects a 7-word goal", () => {
    expect(() => routineGoalInput.parse("Send me the top headlines every morning")).toThrow("Routine description must be exactly 6 words");
  });
  it("rejects an empty goal", () => {
    expect(() => routineGoalInput.parse("")).toThrow();
  });
});

describe("libraryNameInput (exactly 3 words)", () => {
  it("accepts a 3-word file name", () => {
    expect(libraryNameInput.parse("Gold price report")).toBe("Gold price report");
  });
  it("rejects a 2-word file name", () => {
    expect(() => libraryNameInput.parse("Gold report")).toThrow("File name must be exactly 3 words");
  });
  it("rejects a 4-word file name", () => {
    expect(() => libraryNameInput.parse("Gold price report today")).toThrow("File name must be exactly 3 words");
  });
});

describe("routineInput", () => {
  it("accepts a valid daily routine", () => {
    const parsed = routineInput.parse({ title: "Morning news briefing please", goal: "Send me the top headlines daily", interval_hours: 24 });
    expect(parsed.interval_hours).toBe(24);
  });
  it("accepts a valid weekly routine", () => {
    const parsed = routineInput.parse({ title: "Weekly sales summary please", goal: "Send me the weekly sales numbers", interval_hours: 168 });
    expect(parsed.interval_hours).toBe(168);
  });
  it("defaults the interval to daily (24h)", () => {
    const parsed = routineInput.parse({ title: "Morning news briefing please", goal: "Send me the top headlines daily" });
    expect(parsed.interval_hours).toBe(24);
  });
  it("rejects an interval that is neither daily nor weekly", () => {
    expect(() => routineInput.parse({ title: "Morning news briefing please", goal: "Send me the top headlines daily", interval_hours: 12 })).toThrow();
  });
  it("accepts an interval in minutes within range", () => {
    const parsed = routineInput.parse({ title: "Morning news briefing please", goal: "Send me the top headlines daily", interval_minutes: 60 });
    expect(parsed.interval_minutes).toBe(60);
  });
  it("rejects an interval under 5 minutes", () => {
    expect(() => routineInput.parse({ title: "Morning news briefing please", goal: "Send me the top headlines daily", interval_minutes: 4 })).toThrow();
  });
  it("rejects an interval over 7 days in minutes", () => {
    expect(() => routineInput.parse({ title: "Morning news briefing please", goal: "Send me the top headlines daily", interval_minutes: 10081 })).toThrow();
  });
});

describe("nextMinuteRoutineRun", () => {
  const from = new Date("2026-12-11T01:00:00Z");
  it("adds the interval in minutes", () => {
    expect(nextMinuteRoutineRun(60, from)).toBe("2026-12-11T02:00:00.000Z");
    expect(nextMinuteRoutineRun(5, from)).toBe("2026-12-11T01:05:00.000Z");
    expect(nextMinuteRoutineRun(10080, from)).toBe("2026-12-18T01:00:00.000Z");
  });
  it("rejects intervals under 5 minutes", () => {
    expect(() => nextMinuteRoutineRun(4, from)).toThrow("Choose an interval between 5 minutes and 7 days");
  });
  it("rejects intervals over 7 days", () => {
    expect(() => nextMinuteRoutineRun(10081, from)).toThrow("Choose an interval between 5 minutes and 7 days");
  });
  it("rejects non-integer minutes", () => {
    expect(() => nextMinuteRoutineRun(30.5, from)).toThrow();
  });
});

describe("nextRoutineRun", () => {
  const from = new Date("2026-12-11T01:00:00Z");
  it("adds 24h for a daily routine with no previous run", () => {
    expect(nextRoutineRun(24, from)).toBe("2026-12-12T01:00:00.000Z");
  });
  it("adds 168h for a weekly routine with no previous run", () => {
    expect(nextRoutineRun(168, from)).toBe("2026-12-18T01:00:00.000Z");
  });
  it("keeps the original clock time from the previous run (no drift)", () => {
    // Previous run was Dec 10 at 09:00; next is Dec 11 at 09:00, not "now + 24h" (01:00).
    expect(nextRoutineRun(24, from, "2026-12-10T09:00:00.000Z")).toBe("2026-12-11T09:00:00.000Z");
  });
  it("steps forward past now when the previous run is old", () => {
    // Previous run Dec 5 at 09:00; from Dec 11 01:00, the next slot is Dec 11 09:00.
    expect(nextRoutineRun(24, from, "2026-12-05T09:00:00.000Z")).toBe("2026-12-11T09:00:00.000Z");
  });
  it("steps a weekly routine forward from an old previous run", () => {
    // Previous weekly run Dec 3 at 09:00; from Dec 11 01:00, next is Dec 17 09:00.
    expect(nextRoutineRun(168, from, "2026-12-03T09:00:00.000Z")).toBe("2026-12-17T09:00:00.000Z");
  });
  it("falls back to now + interval for an invalid previous run", () => {
    expect(nextRoutineRun(24, from, "not-a-date")).toBe("2026-12-12T01:00:00.000Z");
  });
  it("rejects an interval that is neither daily nor weekly", () => {
    expect(() => nextRoutineRun(12, from)).toThrow("Choose daily or weekly");
  });
});

describe("nextAnchoredRun", () => {
  const from = new Date("2026-12-11T01:00:00Z");
  it("returns the anchor itself when it is still in the future", () => {
    expect(nextAnchoredRun(24, "2026-12-11T09:00:00.000Z", from)).toBe("2026-12-11T09:00:00.000Z");
  });
  it("steps the anchor forward to the next grid slot after now", () => {
    // Anchor Dec 10 09:00, daily: next slot after Dec 11 01:00 is Dec 11 09:00.
    expect(nextAnchoredRun(24, "2026-12-10T09:00:00.000Z", from)).toBe("2026-12-11T09:00:00.000Z");
  });
  it("keeps a weekly anchor on its 7-day grid", () => {
    // Anchor Dec 3 09:00, weekly: next slot after Dec 11 01:00 is Dec 17 09:00.
    expect(nextAnchoredRun(168, "2026-12-03T09:00:00.000Z", from)).toBe("2026-12-17T09:00:00.000Z");
  });
  it("falls back to now + interval for an invalid anchor", () => {
    expect(nextAnchoredRun(24, "not-a-date", from)).toBe("2026-12-12T01:00:00.000Z");
  });
  it("rejects a bad interval", () => {
    expect(() => nextAnchoredRun(12, "2026-12-11T09:00:00.000Z", from)).toThrow("Choose daily or weekly");
  });
});

describe("validTimeZone", () => {
  it("passes valid zones through", () => {
    expect(validTimeZone("Africa/Cairo")).toBe("Africa/Cairo");
    expect(validTimeZone("UTC")).toBe("UTC");
  });
  it("falls back to UTC for invalid, missing or empty zones", () => {
    expect(validTimeZone("Not/AZone")).toBe("UTC");
    expect(validTimeZone(undefined)).toBe("UTC");
    expect(validTimeZone(null)).toBe("UTC");
    expect(validTimeZone("")).toBe("UTC");
  });
});

describe("firstRoutineRun", () => {
  // From Dec 11 01:00 UTC = Dec 11 03:00 Cairo.
  const from = new Date("2026-12-11T01:00:00Z");
  it("returns the next 09:00 in Cairo (07:00 UTC) for a daily routine", () => {
    expect(firstRoutineRun({ hours: 24, timeOfDay: "09:00", timeZone: "Africa/Cairo" }, from)).toBe("2026-12-11T07:00:00.000Z");
  });
  it("moves to tomorrow when today's slot has passed in the user's zone", () => {
    // From Dec 11 01:00 UTC (03:00 Cairo), 02:00 Cairo has passed today; next is Dec 12 02:00 Cairo = Dec 12 00:00 UTC.
    expect(firstRoutineRun({ hours: 24, timeOfDay: "02:00", timeZone: "Africa/Cairo" }, from)).toBe("2026-12-12T00:00:00.000Z");
  });
  it("finds the next Saturday for a weekly routine", () => {
    // Dec 11 2026 is a Friday. Next Saturday 10:00 Cairo = Dec 12 08:00 UTC.
    expect(firstRoutineRun({ hours: 168, timeOfDay: "10:00", dayOfWeek: 6, timeZone: "Africa/Cairo" }, from)).toBe("2026-12-12T08:00:00.000Z");
  });
  it("finds the same-day slot when today is the weekly day and the time is ahead", () => {
    // Dec 11 2026 is a Friday. Friday 10:00 Cairo = Dec 11 08:00 UTC, which is after 01:00 UTC.
    expect(firstRoutineRun({ hours: 168, timeOfDay: "10:00", dayOfWeek: 5, timeZone: "Africa/Cairo" }, from)).toBe("2026-12-11T08:00:00.000Z");
  });
  it("moves to next week when today's weekly slot has passed", () => {
    // Friday 02:00 Cairo = Dec 11 00:00 UTC, which is before 01:00 UTC; next is Dec 18 00:00 UTC.
    expect(firstRoutineRun({ hours: 168, timeOfDay: "02:00", dayOfWeek: 5, timeZone: "Africa/Cairo" }, from)).toBe("2026-12-18T00:00:00.000Z");
  });
  it("defaults to UTC when no zone is given", () => {
    expect(firstRoutineRun({ hours: 24, timeOfDay: "09:00" }, from)).toBe("2026-12-11T09:00:00.000Z");
  });
  it("accepts single-digit hours", () => {
    expect(firstRoutineRun({ hours: 24, timeOfDay: "9:00", timeZone: "UTC" }, from)).toBe("2026-12-11T09:00:00.000Z");
  });
  it("rejects a malformed time", () => {
    expect(() => firstRoutineRun({ hours: 24, timeOfDay: "25:00" }, from)).toThrow("Use a time like 09:00 or 18:30");
    expect(() => firstRoutineRun({ hours: 24, timeOfDay: "9am" }, from)).toThrow("Use a time like 09:00 or 18:30");
    expect(() => firstRoutineRun({ hours: 24, timeOfDay: "" }, from)).toThrow("Use a time like 09:00 or 18:30");
  });
});

describe("routineScheduleInput", () => {
  it("accepts a time and weekday", () => {
    const parsed = routineScheduleInput.parse({ time_of_day: "10:00", day_of_week: 6, timezone: "Africa/Cairo" });
    expect(parsed.time_of_day).toBe("10:00");
    expect(parsed.day_of_week).toBe(6);
  });
  it("accepts an empty schedule", () => {
    expect(routineScheduleInput.parse({})).toEqual({});
  });
  it("rejects a malformed time", () => {
    expect(() => routineScheduleInput.parse({ time_of_day: "25:00" })).toThrow();
  });
  it("rejects a weekday outside 0-6", () => {
    expect(() => routineScheduleInput.parse({ day_of_week: 7 })).toThrow();
    expect(() => routineScheduleInput.parse({ day_of_week: -1 })).toThrow();
  });
});

describe("extractScheduleFromText", () => {
  it("reads an English weekday and 24h time", () => {
    expect(extractScheduleFromText("Every Saturday at 10:00")).toEqual({ day_of_week: 6, time_of_day: "10:00" });
  });
  it("reads an English weekday and a 12h AM/PM time", () => {
    expect(extractScheduleFromText("Every Friday at 10:00 AM")).toEqual({ day_of_week: 5, time_of_day: "10:00" });
    expect(extractScheduleFromText("Every Friday at 10:00 PM")).toEqual({ day_of_week: 5, time_of_day: "22:00" });
  });
  it("reads a bare time with no weekday", () => {
    expect(extractScheduleFromText("Remind me at 09:30")).toEqual({ time_of_day: "09:30" });
  });
  it("reads an hour-only time", () => {
    expect(extractScheduleFromText("Call me at 10 AM")).toEqual({ time_of_day: "10:00" });
    expect(extractScheduleFromText("Call me at 10 PM")).toEqual({ time_of_day: "22:00" });
  });
  it("reads an Arabic weekday and time", () => {
    expect(extractScheduleFromText("كل سبت الساعة 10 صباحا")).toEqual({ day_of_week: 6, time_of_day: "10:00" });
    expect(extractScheduleFromText("كل جمعة الساعة 10 مساء")).toEqual({ day_of_week: 5, time_of_day: "22:00" });
  });
  it("reads Arabic-Indic digits", () => {
    expect(extractScheduleFromText("كل سبت الساعة ١٠:٣٠")).toEqual({ day_of_week: 6, time_of_day: "10:30" });
  });
  it("reads abbreviated English weekdays", () => {
    expect(extractScheduleFromText("Every Mon at 08:00")).toEqual({ day_of_week: 1, time_of_day: "08:00" });
    expect(extractScheduleFromText("Every Fri at 08:00")).toEqual({ day_of_week: 5, time_of_day: "08:00" });
  });
  it("returns {} when no schedule is named", () => {
    expect(extractScheduleFromText("Send me the news")).toEqual({});
    expect(extractScheduleFromText("")).toEqual({});
  });
  it("converts 12 AM to midnight and 12 PM to noon", () => {
    expect(extractScheduleFromText("at 12:00 AM")).toEqual({ time_of_day: "00:00" });
    expect(extractScheduleFromText("at 12:00 PM")).toEqual({ time_of_day: "12:00" });
  });
  it("ignores an impossible hour", () => {
    expect(extractScheduleFromText("at 25:00")).toEqual({});
  });
});

describe("rederiveRoutineFirstRun", () => {
  const from = new Date("2026-12-11T01:00:00Z");
  it("derives the next run from text naming Saturday 10:00 Cairo", () => {
    expect(rederiveRoutineFirstRun("Every Saturday at 10:00", 168, "Africa/Cairo", from)).toBe("2026-12-12T08:00:00.000Z");
  });
  it("returns null when the text names no time", () => {
    expect(rederiveRoutineFirstRun("Send me the news", 24, "Africa/Cairo", from)).toBeNull();
  });
  it("derives a daily run from a bare time", () => {
    expect(rederiveRoutineFirstRun("Remind me at 09:00", 24, "Africa/Cairo", from)).toBe("2026-12-11T07:00:00.000Z");
  });
});

describe("routineScheduleMismatch", () => {
  it("returns false when the stored run matches the named time in some timezone", () => {
    // Named 10:00; stored run Dec 12 08:00 UTC = 10:00 Cairo. Matches.
    expect(routineScheduleMismatch("Every Saturday at 10:00", 168, "2026-12-12T08:00:00.000Z")).toBe(false);
  });
  it("returns true when no timezone can make the stored run match the named time", () => {
    // Named 10:00 on Saturday; stored run Dec 12 08:00 UTC is Saturday 10:00 Cairo — matches, so use a different stored time.
    // Stored run Dec 13 08:00 UTC = Sunday 10:00 Cairo — wrong weekday for a Saturday routine.
    expect(routineScheduleMismatch("Every Saturday at 10:00", 168, "2026-12-13T08:00:00.000Z")).toBe(true);
  });
  it("returns false when the text names no time", () => {
    expect(routineScheduleMismatch("Send me the news", 24, "2026-12-11T07:00:00.000Z")).toBe(false);
  });
  it("returns false for an unparseable stored run", () => {
    expect(routineScheduleMismatch("Every Saturday at 10:00", 168, "not-a-date")).toBe(false);
  });
  it("ignores the weekday for daily routines", () => {
    // Daily routine naming Saturday 10:00; stored run Dec 13 (Sunday) 08:00 UTC = 10:00 Cairo — time matches, weekday ignored for daily.
    expect(routineScheduleMismatch("Every Saturday at 10:00", 24, "2026-12-13T08:00:00.000Z")).toBe(false);
  });
});

describe("validateVaultDetail", () => {
  it("accepts exactly 4 digits for a card", () => {
    expect(validateVaultDetail("card", "1234")).toBe("1234");
    expect(validateVaultDetail("card", " 1234 ")).toBe("1234");
  });
  it("rejects a full card number or anything else for a card", () => {
    expect(() => validateVaultDetail("card", "1234567812345678")).toThrow("Enter only the last 4 digits, never the full card number or security code");
    expect(() => validateVaultDetail("card", "123")).toThrow();
    expect(() => validateVaultDetail("card", "abcd")).toThrow();
    expect(() => validateVaultDetail("card", "12345")).toThrow();
  });
  it("passes other kinds through unchanged (trimmed)", () => {
    expect(validateVaultDetail("password", "  secret  ")).toBe("secret");
    expect(validateVaultDetail("note", "hello")).toBe("hello");
  });
});
