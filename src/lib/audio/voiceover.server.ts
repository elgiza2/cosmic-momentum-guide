/** Server-only: professional narration through LiveKit Inference TTS with measured word timings. */
import { z } from "zod";

const SAMPLE_RATE = 44100;

export const voiceoverInput = z.object({
  text: z.string().trim().min(1).max(3000),
  language: z.string().regex(/^[a-z]{2}$/).default("en"),
  gender: z.enum(["masculine", "feminine", "any"]).default("any"),
  accent: z.string().trim().max(40).optional(),
  voice_id: z.string().uuid().optional(),
  speed: z.number().min(0.6).max(1.5).default(1),
  emotion: z.enum(["neutral", "calm", "excited", "content", "confident", "sad", "angry"]).optional(),
  name: z.string().regex(/^[a-zA-Z0-9_-]{1,60}\.wav$/).default("voiceover.wav"),
}).strict();
export type VoiceoverInput = z.infer<typeof voiceoverInput>;

type CatalogueVoice = { id: string; name: string; language?: string; gender?: string; accents?: { accent?: string; locale?: string; is_native?: boolean }[] };

/** Ranks catalogue voices: native speaker of the language first, then requested accent and gender. */
export function chooseVoice(voices: CatalogueVoice[], language: string, gender: string, accent?: string) {
  const hint = accent?.toLowerCase().replace(/\s+/g, "-");
  const score = (v: CatalogueVoice) => {
    let s = 0;
    if (v.language === language) s += 8;
    const native = (v.accents || []).find((a) => a.is_native);
    if (native?.locale?.startsWith(language)) s += 4;
    if (hint && (v.accents || []).some((a) => a.accent?.includes(hint) || a.locale?.toLowerCase().includes(hint))) s += 6;
    if (gender !== "any" && v.gender === gender) s += 5;
    return s;
  };
  return [...voices].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Wraps 16-bit mono PCM in a WAV container. */
export function wavFile(pcm: Uint8Array, rate = SAMPLE_RATE) {
  const out = new Uint8Array(44 + pcm.byteLength);
  const v = new DataView(out.buffer);
  const str = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + pcm.byteLength, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, pcm.byteLength, true);
  out.set(pcm, 44);
  return out;
}

export async function synthesizeVoiceover(raw: unknown, deps?: import("@/lib/livekit/speech.server").SpeechDeps) {
  const a = voiceoverInput.parse(raw);
  const { getLivekitCredentials } = await import("@/lib/livekit/credentials.server");
  const creds = getLivekitCredentials();
  if (!creds) throw new Error("Voiceover is not configured (LiveKit key missing).");
  const { CURATED_VOICES } = await import("@/lib/livekit/catalogue");
  const { LIVEKIT_DEFAULT_VOICE_ID } = await import("@/lib/livekit/session");
  let voice: { id: string; name: string } | null = a.voice_id ? { id: a.voice_id, name: "custom" } : null;
  if (!voice) {
    voice = chooseVoice(CURATED_VOICES, a.language, a.gender, a.accent);
    if (!voice) voice = { id: LIVEKIT_DEFAULT_VOICE_ID, name: "Ceyo default" };
  }
  const { synthesizeSpeech } = await import("@/lib/livekit/speech.server");
  // Word timings come from the Inference TTS aligned transcript (add_timestamps);
  // when the model does not return them, words is [] and captions are omitted — never estimated.
  const { wav, durationSeconds, words } = await synthesizeSpeech(
    creds,
    { text: a.text, voiceId: voice.id, language: a.language, speed: a.speed, emotion: a.emotion, timestamps: true },
    deps,
  );
  const pcm = new Uint8Array(wav.buffer, wav.byteOffset + 44, wav.byteLength - 44);
  return { input: a, voice, wav: wavFile(pcm, 24000), duration: Math.round(durationSeconds * 1000) / 1000, words };
}
