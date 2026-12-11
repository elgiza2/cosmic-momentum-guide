/**
 * Browser-only: resample decoded audio to 16 kHz mono 16-bit PCM WAV.
 * The LiveKit Inference STT path runs in-process on 16 kHz PCM, and the
 * serverless route has no ffmpeg — so the client decodes the MediaRecorder
 * blob (webm/opus or mp4) and uploads WAV instead of the raw recording.
 */
export interface DecodedAudio {
  numberOfChannels: number;
  length: number;
  sampleRate: number;
  getChannelData(channel: number): Float32Array;
}

export function resampleToWav16k(audio: DecodedAudio, targetRate = 16000): Blob {
  const channels = audio.numberOfChannels;
  const length = audio.length;
  const rate = audio.sampleRate;
  const mono = new Float32Array(length);
  for (let c = 0; c < channels; c++) {
    const data = audio.getChannelData(c);
    for (let i = 0; i < length; i++) mono[i] += data[i] / channels;
  }
  const outLength = Math.max(1, Math.round((length * targetRate) / rate));
  const pcm = new Int16Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const src = (i * rate) / targetRate;
    const i0 = Math.min(length - 1, Math.floor(src));
    const i1 = Math.min(length - 1, i0 + 1);
    const frac = src - i0;
    const sample = mono[i0] * (1 - frac) + mono[i1] * frac;
    pcm[i] = Math.max(-32768, Math.min(32767, Math.round(sample * 32768)));
  }
  const buffer = new ArrayBuffer(44 + pcm.byteLength);
  const view = new DataView(buffer);
  const writeString = (offset: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i)); };
  writeString(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, pcm.byteLength, true);
  new Uint8Array(buffer, 44).set(new Uint8Array(pcm.buffer));
  return new Blob([buffer], { type: "audio/wav" });
}
