import { describe, expect, it } from "vitest";
import { resampleToWav16k, type DecodedAudio } from "./wavEncode";

function readPcm(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  const rate = view.getUint32(24, true);
  const len = view.getUint32(40, true) / 2;
  const pcm: number[] = [];
  for (let i = 0; i < len; i++) pcm.push(view.getInt16(44 + i * 2, true));
  return { rate, pcm };
}

describe("resampleToWav16k", () => {
  it("encodes 16 kHz mono samples unchanged", async () => {
    const audio: DecodedAudio = {
      numberOfChannels: 1, length: 4, sampleRate: 16000,
      getChannelData: () => new Float32Array([0.5, -0.5, 1, -1]),
    };
    const blob = resampleToWav16k(audio);
    expect(blob.type).toBe("audio/wav");
    const { rate, pcm } = readPcm(await blob.arrayBuffer());
    expect(rate).toBe(16000);
    expect(pcm).toEqual([16384, -16384, 32767, -32768]);
  });
  it("downsamples 32 kHz to 16 kHz", async () => {
    const audio: DecodedAudio = {
      numberOfChannels: 1, length: 4, sampleRate: 32000,
      getChannelData: () => new Float32Array([0, 0.5, 1, 0.5]),
    };
    const { pcm } = readPcm(await resampleToWav16k(audio).arrayBuffer());
    expect(pcm).toEqual([0, 32767]);
  });
  it("mixes stereo to mono", async () => {
    const audio: DecodedAudio = {
      numberOfChannels: 2, length: 2, sampleRate: 16000,
      getChannelData: (c) => (c === 0 ? new Float32Array([1, 1]) : new Float32Array([-1, -1])),
    };
    const { pcm } = readPcm(await resampleToWav16k(audio).arrayBuffer());
    expect(pcm).toEqual([0, 0]);
  });
});
