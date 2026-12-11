import { z } from "zod";
import type { Computer } from "./e2b.server";

const input = z.object({ source: z.string().url().refine((u) => u.startsWith("https://"), "Public HTTPS audio/video URL required"), max_words_per_caption: z.number().int().min(1).max(12).default(5) }).strict();
type Word = { word: string; punctuated_word?: string; start: number; end: number };

/** Groups measured words into caption chunks whose `words` match the text exactly (karaoke-ready). */
export function groupWords(words: Word[], max: number) {
  const out: { text: string; start: number; end: number; words: { text: string; start: number; end: number }[] }[] = [];
  let cur: { text: string; start: number; end: number }[] = [];
  const flush = () => { if (cur.length) out.push({ text: cur.map((w) => w.text).join(" "), start: cur[0].start, end: cur[cur.length - 1].end, words: cur }); cur = []; };
  for (const w of words) {
    const text = (w.punctuated_word || w.word).trim().replace(/\s+/g, "");
    if (!text) continue;
    if (cur.length && w.start - cur[cur.length - 1].end > 0.6) flush();
    cur.push({ text, start: Math.round(w.start * 1000) / 1000, end: Math.round(w.end * 1000) / 1000 });
    if (cur.length >= max || /[.!?؟،,]$/.test(text)) flush();
  }
  flush();
  return out;
}

// LiveKit Inference STT runs in-process on PCM, so there is no URL-listen path:
// the task computer downloads the file and decodes it to 16 kHz mono WAV with
// ffmpeg, then the base64 WAV round-trips back here. That caps audio at ~60 s.
const MAX_WAV_BYTES = 60 * 16000 * 2 + 44;

/** Real per-word timings from LiveKit Inference STT (multilingual), never estimated. */
export async function transcribeWords(raw: unknown, computer: Computer) {
  const a = input.parse(raw);
  const { getLivekitCredentials } = await import("@/lib/livekit/credentials.server");
  const creds = getLivekitCredentials();
  if (!creds) throw new Error("Speech timing is not configured (LiveKit key missing).");
  const script = [
    "import base64, subprocess, urllib.request",
    `urllib.request.urlretrieve(${JSON.stringify(a.source)}, "/home/user/_timing_src")`,
    `subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "/home/user/_timing_src", "-ac", "1", "-ar", "16000", "-sample_fmt", "s16", "/home/user/_timing.wav"], check=True)`,
    `print(base64.b64encode(open("/home/user/_timing.wav", "rb").read()).decode())`,
  ].join("\n");
  const result = await computer.run(script, "python", 120000);
  if (!result.ok) throw new Error(`Speech timing failed: ${result.output.slice(-300)}`);
  const b64 = result.output.trim().split("\n").filter(Boolean).pop() || "";
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  if (!bytes.byteLength || bytes.byteLength > MAX_WAV_BYTES) throw new Error("Audio is longer than 60 seconds; use a shorter clip.");
  const { decodeWav, transcribePcm } = await import("@/lib/livekit/speech.server");
  const parsed = decodeWav(bytes);
  const { text, words } = await transcribePcm(creds, parsed);
  const detected = undefined;
  return JSON.stringify({ language: detected ?? null, transcript: text, captions: groupWords(words.map((w) => ({ word: w.text, start: w.start, end: w.end })), a.max_words_per_caption), instruction: "These are measured timings relative to the start of this file. Shift by the scene start if the audio starts later, then pass captions to create_video_montage with caption_style karaoke and the same file as narration." });
}
