import { describe, expect, it } from "vitest";
import { buildCallInstructions, chatMessageText, parseDispatchMetadata, ttsModelForVoice, LIVEKIT_DEFAULT_VOICE_ID } from "./session";

describe("dispatch metadata", () => {
  it("parses the worker metadata and fills defaults", () => {
    expect(parseDispatchMetadata(JSON.stringify({ agentName: "Layla", language: "ar" }))).toEqual({
      agentName: "Layla", agentPrompt: "", reason: "", voiceId: LIVEKIT_DEFAULT_VOICE_ID, language: "ar",
    });
  });
  it("falls back to defaults on invalid JSON", () => {
    expect(parseDispatchMetadata("not json").voiceId).toBe(LIVEKIT_DEFAULT_VOICE_ID);
    expect(parseDispatchMetadata("").language).toBe("en");
  });
  it("maps a stored Cartesia voice id to the Inference TTS model string", () => {
    expect(ttsModelForVoice("9626c31c-bec5-4cca-baa8-f8ba9e84c8bc")).toBe("cartesia/sonic-3:9626c31c-bec5-4cca-baa8-f8ba9e84c8bc");
    expect(ttsModelForVoice("")).toBe(`cartesia/sonic-3:${LIVEKIT_DEFAULT_VOICE_ID}`);
  });
});

describe("call instructions", () => {
  it("greets first and uses Egyptian Arabic for ar", () => {
    const text = buildCallInstructions({ agentName: "Layla", agentPrompt: "Be kind.", reason: "", language: "ar" });
    expect(text).toContain("Layla");
    expect(text).toContain("Be kind.");
    expect(text).toContain("Egyptian Arabic");
    expect(text).toContain("short friendly greeting");
  });
  it("opens with the reason on a bot-initiated call", () => {
    const text = buildCallInstructions({ agentName: "Layla", agentPrompt: "", reason: "Your order shipped.", language: "en" });
    expect(text).toContain("Your order shipped.");
    expect(text).toContain("telling them why you are calling");
  });
});

describe("chatMessageText", () => {
  it("extracts plain text from string and array content", () => {
    expect(chatMessageText({ content: " hello " })).toBe("hello");
    expect(chatMessageText({ content: ["a", "b"] })).toBe("a b");
    expect(chatMessageText({ content: [{ type: "text", text: "x" }] })).toBe("x");
    expect(chatMessageText({ content: [{ transcript: "spoken" }] })).toBe("spoken");
    expect(chatMessageText({})).toBe("");
  });
});
