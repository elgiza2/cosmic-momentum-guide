import { describe, expect, it } from "vitest";
import { decodeWav, encodeWav, synthesizeSpeech, transcribePcm } from "./speech.server";

const creds = { url: "wss://test.livekit.cloud", apiKey: "test-key", apiSecret: "test-secret" };

describe("WAV encode/decode", () => {
  it("round-trips 16-bit mono PCM", () => {
    const pcm = new Int16Array([0, 1000, -1000, 32767, -32768]);
    const wav = encodeWav(pcm, 16000);
    const back = decodeWav(wav);
    expect(back.sampleRate).toBe(16000);
    expect(Array.from(back.pcm)).toEqual([0, 1000, -1000, 32767, -32768]);
  });
  it("rejects non-WAV input", () => {
    expect(() => decodeWav(new Uint8Array([1, 2, 3]))).toThrow(/WAV/);
    expect(() => decodeWav(new TextEncoder().encode("RIFF....WAVEfmt not-pcm"))).toThrow();
  });
});

describe("synthesizeSpeech", () => {
  it("collects TTS frames and word timings into a WAV", async () => {
    const frames = [
      { frame: { data: new Int16Array([100, -100, 200]), sampleRate: 24000 }, timedTranscripts: [{ text: "hello", startTime: 0, endTime: 0.5 }] },
      { frame: { data: new Int16Array([300]), sampleRate: 24000 }, timedTranscripts: [{ text: "world", startTime: 0.5, endTime: 1 }] },
    ];
    const deps = {
      createTts: () => ({
        synthesize: async function* () { yield* frames; },
      }),
    };
    const result = await synthesizeSpeech(creds, { text: "hello world", voiceId: "voice-1", language: "en", timestamps: true }, deps as never);
    expect(result.sampleRate).toBe(24000);
    expect(result.durationSeconds).toBeCloseTo(4 / 24000);
    expect(result.words).toEqual([
      { text: "hello", start: 0, end: 0.5 },
      { text: "world", start: 0.5, end: 1 },
    ]);
    const back = decodeWav(result.wav);
    expect(Array.from(back.pcm)).toEqual([100, -100, 200, 300]);
  });
  it("fails when the model returns no audio", async () => {
    const deps = { createTts: () => ({ synthesize: async function* () { /* no frames */ } }) };
    await expect(synthesizeSpeech(creds, { text: "hi", voiceId: "v", language: "en" }, deps as never)).rejects.toThrow(/unavailable/);
  });
});

describe("transcribePcm", () => {
  /** Fake STT stream yielding the given transcript events. */
  const fakeStt = (events: unknown[]) => ({
    stream: () => ({
      pushFrame() {},
      flush() {},
      endInput() {},
      async close() {},
      async *[Symbol.asyncIterator]() { yield* events; },
    }),
  });
  it("returns text and word timings from the STT plugin", async () => {
    const deps = {
      createStt: () => fakeStt([
        { alternatives: [{ text: "hello world", words: [
          { text: "hello", startTime: 0, endTime: 0.2 },
          { text: "world", startTime: 0.2, endTime: 0.4 },
        ] }] },
      ]),
    };
    const result = await transcribePcm(creds, { pcm: new Int16Array(16000), sampleRate: 16000 }, deps as never);
    expect(result.text).toBe("hello world");
    expect(result.words).toEqual([
      { text: "hello", start: 0, end: 0.2 },
      { text: "world", start: 0.2, end: 0.4 },
    ]);
  });
  it("takes the last non-empty transcript over interim prefixes", async () => {
    const deps = {
      createStt: () => fakeStt([
        { alternatives: [{ text: "hel", words: [] }] },
        { alternatives: [{ text: "hello world", words: [{ text: "hello world", startTime: 0, endTime: 0.4 }] }] },
        { alternatives: [{ text: "", words: [] }] },
      ]),
    };
    const result = await transcribePcm(creds, { pcm: new Int16Array(16000), sampleRate: 16000 }, deps as never);
    expect(result.text).toBe("hello world");
    expect(result.words).toEqual([{ text: "hello world", start: 0, end: 0.4 }]);
  });
});
