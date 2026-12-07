import { describe, expect, it } from "vitest";
import { botTimelineIds, newestTimelineIds } from "./botTimeline";
describe("one continuing bot timeline", () => {
  const rows = [
    { id: "later", bot_id: "ceyo", group_id: null, created_at: "2026-11-16" },
    { id: "first", bot_id: "ceyo", group_id: null, created_at: "2026-11-15" },
    { id: "other", bot_id: "helper", group_id: null, created_at: "2026-11-14" },
    { id: "channel", bot_id: "ceyo", group_id: null, created_at: "2026-11-13" },
    { id: "group", bot_id: "ceyo", group_id: "team", created_at: "2026-11-12" },
  ];
  it("includes every old app thread in chronological order for the same bot", () => {
    expect(botTimelineIds(rows, "ceyo", null, new Set(["channel"]))).toEqual(["first", "later"]);
  });
  it("keeps the group's history separate", () => {
    expect(botTimelineIds(rows, "ceyo", "team", new Set())).toEqual(["group"]);
  });
});

describe("newest slice of a bot timeline", () => {
  // 250 threads for one bot, one per day; the history view only ever shows the
  // latest 150 messages, which span at most 150 threads.
  const many = Array.from({ length: 250 }, (_, i) => ({
    id: `t${String(i).padStart(3, "0")}`,
    bot_id: "ceyo",
    group_id: null,
    created_at: `2026-${String(1 + Math.floor(i / 28)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`,
  }));
  it("keeps only the newest threads, still in chronological order", () => {
    const ids = newestTimelineIds(many, "ceyo", null, new Set(), 200);
    expect(ids).toHaveLength(200);
    expect(ids[0]).toBe("t050");
    expect(ids[199]).toBe("t249");
  });
  it("returns everything when there are fewer threads than the cap", () => {
    expect(newestTimelineIds(many.slice(0, 10), "ceyo", null, new Set(), 200)).toHaveLength(10);
  });
  it("still excludes channel threads before capping", () => {
    const channels = new Set(many.slice(200).map((r) => r.id));
    const ids = newestTimelineIds(many, "ceyo", null, channels, 200);
    expect(ids).toHaveLength(200);
    expect(ids[ids.length - 1]).toBe("t199");
  });
});