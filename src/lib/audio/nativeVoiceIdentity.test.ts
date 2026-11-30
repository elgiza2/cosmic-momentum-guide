import { expect, it } from "vitest";
import { nativeVoiceIdentity } from "./nativeVoiceIdentity";
const auto = "a0e99841-438c-4a64-b679-ae501e7d6091";
const explicit = "694f9389-aac1-45b6-b726-9d9369183238";
it("reuses the bot's persisted automatic voice", () => { expect(nativeVoiceIdentity({ voiceSettings: { voice: "Not set", autoVoiceId: auto, language: "Auto" } })).toEqual({ voiceId: auto, language: "" }); });
it("retains an explicitly selected voice instead of reallocating", () => { expect(nativeVoiceIdentity({ voiceSettings: { voice: explicit, autoVoiceId: auto } }).voiceId).toBe(explicit); });
it("does not fabricate a voice when no assignment exists", () => { expect(nativeVoiceIdentity({}).voiceId).toBe(""); });