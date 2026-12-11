import { afterEach, expect, it, vi } from "vitest";
vi.mock("@/lib/livekit/credentials.server", () => ({
  getLivekitCredentials: () => ({ url: "wss://test.livekit.cloud", apiKey: "test-key", apiSecret: "test-secret" }),
  LIVEKIT_NOT_CONFIGURED: "LiveKit voice is not connected",
}));
import { encodeWav } from "@/lib/livekit/speech.server";
import { transcribeAudio } from "./transcribeCore";

afterEach(() => { vi.unstubAllGlobals(); });

const wavBlob = () => {
  const pcm = new Int16Array(16000); // 1s of silence at 16 kHz
  return new Blob([encodeWav(pcm, 16000) as unknown as BlobPart], { type: "audio/wav" });
};

it("transcribes a WAV recording through LiveKit Inference STT", async () => {
  const deps = {
    createStt: () => ({
      stream: () => ({
        pushFrame() {},
        flush() {},
        endInput() {},
        async close() {},
        async *[Symbol.asyncIterator]() {
          yield { alternatives: [{ text: "ازيك", words: [] }] };
        },
      }),
    }),
  };
  const result = await transcribeAudio(wavBlob(), { language: "en" }, deps as never);
  expect(result.status).toBe(200);
  expect(result.body.text).toBe("ازيك");
});

it("rejects non-WAV recordings", async () => {
  const result = await transcribeAudio(new Blob(["voice"], { type: "audio/webm" }), {}, {} as never);
  expect(result.status).toBe(400);
  expect(result.body.error).toMatch(/WAV/);
});

it("rejects empty audio", async () => {
  const result = await transcribeAudio(new Blob([]), {}, {} as never);
  expect(result.status).toBe(400);
});
