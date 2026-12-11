import { describe, expect, it } from "vitest";
import { extractInlineChoiceCards } from "./transcript";

/**
 * Tests for the choice-card fix: the model sometimes writes its question as
 * raw JSON text ({"kind":"choice",...}) instead of calling the ask_user tool,
 * and the chat used to render that JSON verbatim. extractInlineChoiceCards
 * turns the embedded JSON into a real tappable question card and removes the
 * JSON from the reply text.
 */

describe("extractInlineChoiceCards", () => {
  it("extracts a choice card from inline JSON and removes the JSON from the text", () => {
    const input = `Here is the plan.\n{"kind":"choice","question":"Which plan?","options":["Basic","Pro"]}\nLet me know.`;
    const { text, cards } = extractInlineChoiceCards(input);
    expect(cards).toHaveLength(1);
    expect(cards[0].question).toBe("Which plan?");
    expect(cards[0].options).toEqual(["Basic", "Pro"]);
    expect(text).not.toContain('"kind"');
    expect(text).toContain("Here is the plan.");
    expect(text).toContain("Let me know.");
  });
  it("accepts kind 'question' as well as 'choice'", () => {
    const input = `{"kind":"question","question":"Pick one","options":["A","B"]}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards).toHaveLength(1);
    expect(cards[0].kind).toBe("question");
  });
  it("accepts 'choices' as the options key", () => {
    const input = `{"kind":"choice","question":"Pick","choices":["X","Y"]}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards[0].options).toEqual(["X", "Y"]);
  });
  it("accepts labelled options (objects with a label)", () => {
    const input = `{"kind":"choice","question":"Pick","options":[{"label":"First"},{"label":"Second"}]}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards[0].options).toEqual(["First", "Second"]);
  });
  it("accepts a title as the question text", () => {
    const input = `{"kind":"choice","title":"Which one?","options":["A","B"]}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards[0].question).toBe("Which one?");
  });
  it("extracts several cards from one reply", () => {
    const input = `{"kind":"choice","question":"First?","options":["A","B"]} middle {"kind":"choice","question":"Second?","options":["C","D"]}`;
    const { cards, text } = extractInlineChoiceCards(input);
    expect(cards).toHaveLength(2);
    expect(cards[0].question).toBe("First?");
    expect(cards[1].question).toBe("Second?");
    expect(text).toContain("middle");
    expect(text).not.toContain('"kind"');
  });
  it("leaves plain text with no JSON untouched", () => {
    const input = "Just a normal reply with no choices.";
    const { text, cards } = extractInlineChoiceCards(input);
    expect(cards).toEqual([]);
    expect(text).toBe(input);
  });
  it("leaves a card with no options in the text (not a real question)", () => {
    const input = `{"kind":"choice","question":"Pick one","options":[]}`;
    const { text, cards } = extractInlineChoiceCards(input);
    expect(cards).toEqual([]);
    expect(text).toContain('"kind"');
  });
  it("swallows a surrounding ```json fence", () => {
    const input = "Here:\n```json\n{\"kind\":\"choice\",\"question\":\"Pick?\",\"options\":[\"A\",\"B\"]}\n```\nDone.";
    const { text, cards } = extractInlineChoiceCards(input);
    expect(cards).toHaveLength(1);
    expect(text).not.toContain("```");
    expect(text).toContain("Here:");
    expect(text).toContain("Done.");
  });
  it("handles braces inside option strings", () => {
    const input = `{"kind":"choice","question":"Pick?","options":["Use {a}","Use {b}"]}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards).toHaveLength(1);
    expect(cards[0].options).toEqual(["Use {a}", "Use {b}"]);
  });
  it("handles escaped quotes inside strings", () => {
    const input = `{"kind":"choice","question":"Say \\"hi\\"?","options":["Yes","No"]}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards).toHaveLength(1);
    expect(cards[0].question).toBe('Say "hi"?');
  });
  it("leaves incomplete JSON (still streaming) in the text", () => {
    const input = `{"kind":"choice","question":"Pick?","options":["A",`;
    const { text, cards } = extractInlineChoiceCards(input);
    expect(cards).toEqual([]);
    expect(text).toBe(input);
  });
  it("caps options at 8", () => {
    const opts = Array.from({ length: 12 }, (_, i) => `Opt${i}`);
    const input = JSON.stringify({ kind: "choice", question: "Pick?", options: opts });
    const { cards } = extractInlineChoiceCards(input);
    expect(cards[0].options).toHaveLength(8);
  });
  it("marks the card unanswered and allows free text by default", () => {
    const input = `{"kind":"choice","question":"Pick?","options":["A","B"]}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards[0].answered).toBe(false);
    expect(cards[0].allowFreeText).toBe(true);
  });
  it("respects allow_free_text: false", () => {
    const input = `{"kind":"choice","question":"Pick?","options":["A","B"],"allow_free_text":false}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards[0].allowFreeText).toBe(false);
  });
  it("returns one card per identical JSON block (same stable id for both)", () => {
    const input = `{"kind":"choice","question":"Pick?","options":["A","B"]} {"kind":"choice","question":"Pick?","options":["A","B"]}`;
    const { cards } = extractInlineChoiceCards(input);
    expect(cards).toHaveLength(2);
    // The two blocks are identical, so they share the same stable id.
    expect(cards[0].id).toBe(cards[1].id);
    expect(cards[0].question).toBe("Pick?");
  });
  it("handles an empty string", () => {
    expect(extractInlineChoiceCards("")).toEqual({ text: "", cards: [] });
  });
  it("handles null/undefined input gracefully", () => {
    expect(extractInlineChoiceCards(null as any)).toEqual({ text: "", cards: [] });
    expect(extractInlineChoiceCards(undefined as any)).toEqual({ text: "", cards: [] });
  });
  it("gives each card a stable id derived from its question and options", () => {
    const input = `{"kind":"choice","question":"Pick?","options":["A","B"]}`;
    const a = extractInlineChoiceCards(input);
    const b = extractInlineChoiceCards(input);
    expect(a.cards[0].id).toBe(b.cards[0].id);
    expect(a.cards[0].id.length).toBeGreaterThan(0);
  });
  it("gives different cards different ids", () => {
    const a = extractInlineChoiceCards(`{"kind":"choice","question":"First?","options":["A","B"]}`);
    const b = extractInlineChoiceCards(`{"kind":"choice","question":"Second?","options":["C","D"]}`);
    expect(a.cards[0].id).not.toBe(b.cards[0].id);
  });
});
