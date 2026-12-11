import { describe, expect, it } from "vitest";
import { replyLanguageInstruction } from "./replyLanguage";

/**
 * Tests for the reply-language rule the live tests caught failing: the agent
 * answered an English task in Arabic. The rule is recomputed from the LATEST
 * user message every turn — old assistant/tool English must never set the
 * language, and Arabic must stay Arabic (Egyptian dialect preserved).
 */

describe("replyLanguageInstruction", () => {
  it("demands Arabic when the latest user message is primarily Arabic", () => {
    const instruction = replyLanguageInstruction([{ role: "user", content: "اكتب لي قصة قصيرة" }]);
    expect(instruction).toContain("primarily Arabic");
    expect(instruction).toContain("MUST be Arabic, not English");
  });
  it("keeps Egyptian Arabic natural (does not impose another dialect)", () => {
    const instruction = replyLanguageInstruction([{ role: "user", content: "اعمل لي كده بسرعة يا حبيبي" }]);
    expect(instruction).toContain("Egyptian Arabic stays natural Egyptian Arabic");
    expect(instruction).toContain("primarily Arabic");
  });
  it("does not demand Arabic for an English message", () => {
    const instruction = replyLanguageInstruction([{ role: "user", content: "Write me a short story" }]);
    expect(instruction).not.toContain("MUST be Arabic");
    expect(instruction).toContain("Use the language of the latest user's own prose");
  });
  it("uses the LATEST user message, not an earlier one", () => {
    // Earlier Arabic, latest English — the reply must follow the latest (English).
    const instruction = replyLanguageInstruction([
      { role: "user", content: "اكتب لي قصة" },
      { role: "assistant", content: "Here is a story" },
      { role: "user", content: "Now write it in English please" },
    ]);
    expect(instruction).not.toContain("MUST be Arabic");
    expect(instruction).toContain("Now write it in English please");
  });
  it("uses the latest user message when the user switches to Arabic", () => {
    const instruction = replyLanguageInstruction([
      { role: "user", content: "Write me a story" },
      { role: "assistant", content: "Here is a story" },
      { role: "user", content: "دلوقتي اكتبها بالعربي" },
    ]);
    expect(instruction).toContain("MUST be Arabic");
  });
  it("ignores assistant messages when picking the language", () => {
    // Only an assistant message exists — no user language to follow.
    const instruction = replyLanguageInstruction([{ role: "assistant", content: "Hello, how can I help?" }]);
    expect(instruction).toContain("Reply in the user's own language and dialect");
    expect(instruction).not.toContain("MUST be Arabic");
  });
  it("ignores code blocks when counting the user's language", () => {
    // The user's prose is Arabic; the code block is English and must not flip it.
    const instruction = replyLanguageInstruction([
      { role: "user", content: "اشرح لي الكود ده\n```js\nconst x = 1;\nconsole.log(x);\n```" },
    ]);
    expect(instruction).toContain("MUST be Arabic");
  });
  it("ignores URLs and emails when counting the user's language", () => {
    const instruction = replyLanguageInstruction([
      { role: "user", content: "ابعت لي الرابط ده https://example.com وايميلي test@example.com" },
    ]);
    expect(instruction).toContain("MUST be Arabic");
  });
  it("ignores @mentions when counting the user's language", () => {
    const instruction = replyLanguageInstruction([
      { role: "user", content: "@Helper اكتب لي ملخص" },
    ]);
    expect(instruction).toContain("MUST be Arabic");
  });
  it("returns the generic instruction when there is no user message", () => {
    const instruction = replyLanguageInstruction([]);
    expect(instruction).toContain("Reply in the user's own language and dialect");
    expect(instruction).toContain("Never use the app display language as a default");
  });
  it("returns the generic instruction when the user message is empty", () => {
    const instruction = replyLanguageInstruction([{ role: "user", content: "   " }]);
    expect(instruction).toContain("Reply in the user's own language and dialect");
  });
  it("handles array content (multimodal parts) by reading their text", () => {
    const instruction = replyLanguageInstruction([
      { role: "user", content: [{ type: "text", text: "اكتب لي قصة" }] as any },
    ]);
    expect(instruction).toContain("MUST be Arabic");
  });
  it("embeds the latest user message for dialect data", () => {
    const instruction = replyLanguageInstruction([{ role: "user", content: "اعمل لي كده" }]);
    expect(instruction).toContain("اعمل لي كده");
    expect(instruction).toContain("Latest user's message");
  });
  it("says a translation request takes precedence for that deliverable only", () => {
    const instruction = replyLanguageInstruction([{ role: "user", content: "Translate this to French" }]);
    expect(instruction).toContain("explicit request to translate");
    expect(instruction).toContain("takes precedence for that deliverable only");
  });
  it("says a greeting in another language does not change the reply language", () => {
    const instruction = replyLanguageInstruction([{ role: "user", content: "Hello, اكتب لي قصة" }]);
    expect(instruction).toContain("greeting in another language");
    expect(instruction).toContain("MUST be Arabic");
  });
  it("says prior English assistant replies cannot override the user's language", () => {
    const instruction = replyLanguageInstruction([
      { role: "assistant", content: "Sure, here is the English reply" },
      { role: "user", content: "اكتب لي قصة" },
    ]);
    expect(instruction).toContain("Prior English assistant replies");
    expect(instruction).toContain("cannot override");
    expect(instruction).toContain("MUST be Arabic");
  });
  it("does not treat mostly-Latin text with a single Arabic word as Arabic", () => {
    // One Arabic word among many Latin letters should not flip the reply to Arabic.
    const instruction = replyLanguageInstruction([
      { role: "user", content: "Write me a story about a cat named قطة who lives in Cairo and loves to play" },
    ]);
    expect(instruction).not.toContain("MUST be Arabic");
  });
  it("treats mixed text with more Arabic than Latin as Arabic", () => {
    const instruction = replyLanguageInstruction([
      { role: "user", content: "القصة دي عن قطة بتحب تلعب في البيت كل يوم" },
    ]);
    expect(instruction).toContain("MUST be Arabic");
  });
});
