/**
 * Voice catalogue without a Cartesia account.
 *
 * LiveKit Inference TTS accepts a stored Cartesia voice id directly
 * (`cartesia/sonic-3:{voice_id}`), but there is no Inference endpoint that lists
 * voices — so the catalogue is:
 *  1. a small curated list of known-good voices (incl. the old default), and
 *  2. every voice id already stored in the caller's own bots' `voiceSettings`.
 *
 * (2) is load-bearing: `ensureVoiceAssignments` drops a stored voice that is not
 * in the catalogue and reassigns a new one. Including stored ids guarantees no
 * bot ever changes voice because of this migration.
 */
import type { Voice } from "@/lib/audio/voiceSchema";
import { LIVEKIT_DEFAULT_VOICE_ID } from "./session";

export type StoredBotVoice = { id: string; name?: string; language?: string };

/** Cartesia Sonic voices known to work through LiveKit Inference. Language means
 * "can speak this language" (Sonic voices are multilingual), not "native speaker". */
export const CURATED_VOICES: Voice[] = [
  { id: LIVEKIT_DEFAULT_VOICE_ID, name: "Ceyo default", language: "en" },
  { id: "9626c31c-bec5-4cca-baa8-f8ba9e84c8bc", name: "Jacqueline", language: "en" },
  { id: "a167e0f3-df7e-4d52-a9c3-f949145efdab", name: "Blake", language: "en" },
  { id: "6f84f4b8-58a2-430c-8c79-688dad597532", name: "Warm narrator", language: "en" },
];

/** Merge curated voices with the caller's stored bot voices; curated first, deduped by id. */
export function buildVoiceCatalogue(stored: StoredBotVoice[]): Voice[] {
  const seen = new Set<string>();
  const out: Voice[] = [];
  const push = (v: Voice) => {
    if (!v.id || seen.has(v.id)) return;
    seen.add(v.id);
    out.push(v);
  };
  for (const v of CURATED_VOICES) push(v);
  for (const s of stored) {
    push({
      id: s.id,
      name: s.name || `Voice ${s.id.slice(0, 8)}`,
      language: s.language || "en",
    });
  }
  return out;
}

/** Pull stored voice ids out of bot `look` rows (owner-scoped query happens at the call site). */
export function storedVoicesFromLooks(looks: unknown[]): StoredBotVoice[] {
  const out: StoredBotVoice[] = [];
  for (const look of looks) {
    if (!look || typeof look !== "object") continue;
    const settings = (look as { voiceSettings?: unknown }).voiceSettings;
    if (!settings || typeof settings !== "object") continue;
    const s = settings as { voice?: unknown; autoVoiceId?: unknown; language?: unknown };
    const language = typeof s.language === "string" && s.language !== "Auto" ? s.language : undefined;
    // Stored ids are Cartesia UUIDs; "Not set" means unconfigured and must never enter the catalogue.
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const id of [s.voice, s.autoVoiceId]) {
      if (typeof id === "string" && uuid.test(id)) out.push({ id, language });
    }
  }
  return out;
}
