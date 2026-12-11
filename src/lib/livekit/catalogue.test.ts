import { describe, expect, it } from "vitest";
import { CURATED_VOICES, buildVoiceCatalogue, storedVoicesFromLooks } from "./catalogue";
import { LIVEKIT_DEFAULT_VOICE_ID } from "./session";

describe("voice catalogue", () => {
  it("always includes the curated voices, default first", () => {
    const voices = buildVoiceCatalogue([]);
    expect(voices.length).toBeGreaterThanOrEqual(4);
    expect(voices[0].id).toBe(LIVEKIT_DEFAULT_VOICE_ID);
    expect(CURATED_VOICES.map((v) => v.id).every((id) => voices.some((v) => v.id === id))).toBe(true);
  });
  it("adds stored bot voices after the curated ones, deduped by id", () => {
    const stored = "11111111-2222-3333-4444-555555555555";
    const voices = buildVoiceCatalogue([{ id: stored, name: "Mine", language: "ar" }, { id: LIVEKIT_DEFAULT_VOICE_ID }]);
    expect(voices.filter((v) => v.id === LIVEKIT_DEFAULT_VOICE_ID)).toHaveLength(1);
    expect(voices.at(-1)).toEqual({ id: stored, name: "Mine", language: "ar" });
  });
  it("pulls voice and autoVoiceId out of bot look rows", () => {
    const looks = [
      { voiceSettings: { voice: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", autoVoiceId: "ffffffff-1111-2222-3333-444444444444", language: "ar" } },
      { voiceSettings: { voice: "Not set" } },
      null,
      {},
    ];
    expect(storedVoicesFromLooks(looks)).toEqual([
      { id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", language: "ar" },
      { id: "ffffffff-1111-2222-3333-444444444444", language: "ar" },
    ]);
  });
});
