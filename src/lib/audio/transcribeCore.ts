/** Server-only speech-to-text through LiveKit Inference (no Deepgram provider). */
import { getLivekitCredentials, LIVEKIT_NOT_CONFIGURED } from "@/lib/livekit/credentials.server";
import { decodeWav, transcribePcm, type SpeechDeps } from "@/lib/livekit/speech.server";

export interface TranscribeResult {
  text: string;
  error?: string;
}

/**
 * Transcribes a recorded audio blob. Returns a plain `{ text }` payload so the
 * composer can append the words straight into the input.
 * The blob must be a 16-bit PCM WAV — the client decodes the recording before
 * upload (see voiceClient.transcribeRecording).
 */
export async function transcribeAudio(
  file: Blob,
  opts: { language?: string; filename?: string } = {},
  deps: SpeechDeps = {},
): Promise<{ status: number; body: TranscribeResult }> {
  if (!file || file.size === 0) {
    return { status: 400, body: { text: "", error: "Empty audio" } };
  }
  void opts;

  const creds = getLivekitCredentials();
  if (!creds) return { status: 503, body: { text: "", error: "Speech-to-text is not configured" } };
  // Original speech language is detected (language=multi); interface locale must not translate it.
  let parsed;
  try {
    parsed = decodeWav(new Uint8Array(await file.arrayBuffer()));
  } catch {
    return { status: 400, body: { text: "", error: "Upload a WAV recording." } };
  }
  try {
    const { text } = await transcribePcm(creds, parsed, deps);
    return { status: 200, body: { text } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Transcription failed";
    if (message === LIVEKIT_NOT_CONFIGURED) return { status: 503, body: { text: "", error: "Speech-to-text is not configured" } };
    return { status: 502, body: { text: "", error: message.slice(0, 300) || "Transcription failed" } };
  }
}
