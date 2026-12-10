/** Shared LiveKit voice-session facts: agent name, Inference models, dispatch metadata. */
import type { Voice } from "@/lib/audio/voiceSchema";

export const LIVEKIT_AGENT_NAME = "ceyo-voice-agent";

/** LiveKit Inference models for the voice agent pipeline. No per-provider keys. */
export const LIVEKIT_STT_MODEL = "deepgram/nova-3";
export const LIVEKIT_STT_LANGUAGE = "multi";
export const LIVEKIT_LLM_MODEL = "openai/gpt-4o-mini";
export const LIVEKIT_LLM_FALLBACK_MODEL = "google/gemini-2.5-flash";
export const LIVEKIT_TTS_MODEL = "cartesia/sonic-3";
export const LIVEKIT_TTS_FALLBACK_MODEL = "inworld/inworld-tts-1";
/** The voice every bot falls back to when none is stored (same default as the old call path). */
export const LIVEKIT_DEFAULT_VOICE_ID = "a0e99841-438c-4a64-b679-ae501e7d6091";

/** Data the token endpoint embeds in the agent dispatch; the worker builds its session from it. */
export type LivekitCallMetadata = {
  agentName: string;
  agentPrompt: string;
  reason: string;
  voiceId: string;
  language: string;
};

export function parseDispatchMetadata(raw: string): LivekitCallMetadata {
  let parsed: unknown = null;
  try { parsed = JSON.parse(raw); } catch { /* fall through to defaults */ }
  const o = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    agentName: str(o.agentName),
    agentPrompt: str(o.agentPrompt),
    reason: str(o.reason),
    voiceId: str(o.voiceId) || LIVEKIT_DEFAULT_VOICE_ID,
    language: str(o.language) || "en",
  };
}

/** LiveKit Inference TTS model string for a stored Cartesia voice id. */
export function ttsModelForVoice(voiceId: string): string {
  const id = voiceId.trim() || LIVEKIT_DEFAULT_VOICE_ID;
  return `${LIVEKIT_TTS_MODEL}:${id}`;
}

/** The spoken-call system prompt. Same wording as the old Deepgram-agent Settings prompt. */
export function buildCallInstructions(meta: Pick<LivekitCallMetadata, "agentName" | "agentPrompt" | "reason" | "language">): string {
  const language = (meta.language || "en").slice(0, 2).toLowerCase();
  return [
    `You are ${meta.agentName || "the assistant"}, talking with the user on a live phone call.`,
    meta.agentPrompt ? `Your persona and instructions:\n${meta.agentPrompt.slice(0, 6000)}` : "",
    meta.reason
      ? `You placed this call yourself. Reason for calling: ${meta.reason}\nOpen by greeting the user and telling them why you are calling.`
      : "Open with a short friendly greeting and ask how you can help.",
    `Start in ${language === "ar" ? "Egyptian Arabic" : `the user's language (${language})`}. Always answer in the exact language and dialect the user is speaking in their latest words; if they switch language, switch with them.`,
    `Current date and time (Cairo): ${new Date().toLocaleString("en-GB", { timeZone: "Africa/Cairo", dateStyle: "full", timeStyle: "short" })}.`,
    "This is speech: answer briefly and naturally in one to three short sentences, no markdown, lists, emojis, links or code.",
  ].filter(Boolean).join("\n\n");
}

/** Plain-text extraction for a ChatMessage-style item (used for call turns). */
export function chatMessageText(item: { content?: unknown }): string {
  const content = item.content;
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  const parts: string[] = [];
  for (const c of content) {
    if (typeof c === "string") { parts.push(c); continue; }
    if (c && typeof c === "object") {
      const o = c as { text?: unknown; transcript?: unknown };
      if (typeof o.text === "string") parts.push(o.text);
      else if (typeof o.transcript === "string") parts.push(o.transcript);
    }
  }
  return parts.join(" ").trim();
}

export type { Voice };
