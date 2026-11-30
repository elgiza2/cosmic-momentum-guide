import { describe, it, expect } from "vitest";
import { buildTranscript } from "./transcript";
const ev = (result: string) => [
  { id: "u", type: "user.message", content: [{ type: "text", text: "remind me daily at 9" }] },
  { id: "c", type: "agent.tool_use", part: { type: "tool_call", call_id: "k", tool_name: "create_routine", args: { title: "News" } } },
  { id: "r", type: "agent.tool_result", part: { type: "tool_result", call_id: "k", tool_name: "create_routine", status: "ok", result } },
] as never;
const cards = (r: string) => buildTranscript(ev(r), "en", false).flatMap((t: any) => t.cards || []).filter((c: any) => c.taskKind === "routine");
describe("routine card", () => {
  it("shows a card only when the routine was really saved", () => {
    expect(cards(JSON.stringify({ saved: true, id: "1", title: "News", next_run_at: "2026-11-30T07:00:00Z" }))).toHaveLength(1);
    expect(cards(JSON.stringify({ saved: false, title: "News", next_run_at: "2026-11-30T07:00:00Z" }))).toHaveLength(0);
  });
});
