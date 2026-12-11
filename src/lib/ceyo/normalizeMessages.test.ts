import { describe, expect, it } from "vitest";
import { normalizeProviderBody, normalizeProviderMessages } from "./normalizeMessages";

describe("normalizeProviderMessages", () => {
  it("merges the loop's two leading system messages into one", () => {
    const out = normalizeProviderMessages([
      { role: "system", content: "persona" },
      { role: "system", content: "planning rules" },
      { role: "user", content: "هلا" },
    ]);
    expect(out).toEqual([
      { role: "system", content: "persona\n\nplanning rules" },
      { role: "user", content: "هلا" },
    ]);
  });

  it("pulls a checkpoint system summary out of the middle", () => {
    const out = normalizeProviderMessages([
      { role: "system", content: "persona" },
      { role: "user", content: "hi" },
      { role: "system", content: "summary of earlier turns" },
      { role: "assistant", content: "hello" },
      { role: "user", content: "again" },
    ]);
    expect(out.map((m) => m.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(out[0].content).toBe("persona\n\nsummary of earlier turns");
  });

  it("handles system after tool results and keeps tool shape", () => {
    const out = normalizeProviderMessages([
      { role: "system", content: "persona" },
      { role: "assistant", content: null, tool_calls: [{ id: "1" }] },
      { role: "tool", content: "result", tool_call_id: "1" },
      { role: "system", content: "resume note" },
      { role: "user", content: "continue" },
    ]);
    expect(out.map((m) => m.role)).toEqual(["system", "assistant", "tool", "user"]);
    expect(out[0].content).toBe("persona\n\nresume note");
    expect(out[2]).toEqual({ role: "tool", content: "result", tool_call_id: "1" });
  });

  it("leaves a single leading system message untouched", () => {
    const input = [
      { role: "system", content: "persona" },
      { role: "user", content: "hi" },
    ];
    expect(normalizeProviderMessages(input)).toBe(input);
  });

  it("works with no system message and drops empty ones", () => {
    expect(normalizeProviderMessages([{ role: "user", content: "hi" }])).toEqual([
      { role: "user", content: "hi" },
    ]);
    expect(
      normalizeProviderMessages([
        { role: "system", content: "" },
        { role: "user", content: "hi" },
      ]),
    ).toEqual([{ role: "user", content: "hi" }]);
  });

  it("extracts text from array system content", () => {
    const out = normalizeProviderMessages([
      { role: "system", content: [{ type: "text", text: "a" }, { type: "text", text: "b" }] },
      { role: "system", content: "c" },
      { role: "user", content: "hi" },
    ]);
    expect(out[0]).toEqual({ role: "system", content: "a\nb\n\nc" });
  });
});

describe("normalizeProviderBody", () => {
  it("normalizes messages inside a JSON body and keeps other fields", () => {
    const body = JSON.stringify({
      model: "m",
      stream: true,
      messages: [
        { role: "system", content: "a" },
        { role: "user", content: "hi" },
        { role: "system", content: "b" },
      ],
    });
    const parsed = JSON.parse(normalizeProviderBody(body));
    expect(parsed.model).toBe("m");
    expect(parsed.messages).toEqual([
      { role: "system", content: "a\n\nb" },
      { role: "user", content: "hi" },
    ]);
  });

  it("passes non-JSON and message-less bodies through unchanged", () => {
    expect(normalizeProviderBody("not json")).toBe("not json");
    expect(normalizeProviderBody("{}")).toBe("{}");
  });
});
