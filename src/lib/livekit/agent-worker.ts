/**
 * LiveKit voice agent worker: `ceyo-voice-agent`.
 *
 * Long-running process — run with `bun run agent:livekit` (Node >= 22.6, erasable
 * TS only, no build step). It does NOT run inside the serverless app: deploy it
 * on an always-on host (VPS / Fly.io / LiveKit Cloud managed agents).
 *
 * Flow: the token endpoint embeds the call metadata in the agent dispatch; this
 * worker reads `ctx.job.metadata`, builds an AgentSession on LiveKit Inference
 * (STT/LLM/TTS, no per-provider keys), greets first, and publishes every turn
 * as a data packet on topic `ceyo-turns` so the browser can feed call follow-up.
 */
import { fileURLToPath } from "node:url";
import {
  ServerOptions,
  cli,
  defineAgent,
  inference,
  llm,
  stt,
  tts,
  voice,
  type JobContext,
} from "@livekit/agents";
import {
  LIVEKIT_AGENT_NAME,
  LIVEKIT_LLM_FALLBACK_MODEL,
  LIVEKIT_LLM_MODEL,
  LIVEKIT_STT_LANGUAGE,
  LIVEKIT_STT_MODEL,
  LIVEKIT_TTS_FALLBACK_MODEL,
  LIVEKIT_TTS_MODEL,
  buildCallInstructions,
  chatMessageText,
  parseDispatchMetadata,
} from "./session";

const TURN_TOPIC = "ceyo-turns";

function buildSession(meta: ReturnType<typeof parseDispatchMetadata>) {
  return new voice.AgentSession({
    stt: new stt.FallbackAdapter({
      sttInstances: [
        new inference.STT({ model: LIVEKIT_STT_MODEL, language: LIVEKIT_STT_LANGUAGE }),
        new inference.STT({ model: "assemblyai/universal-streaming", language: LIVEKIT_STT_LANGUAGE }),
      ],
    }),
    llm: new llm.FallbackAdapter({
      llms: [
        new inference.LLM({ model: LIVEKIT_LLM_MODEL }),
        new inference.LLM({ model: LIVEKIT_LLM_FALLBACK_MODEL }),
      ],
    }),
    tts: new tts.FallbackAdapter({
      ttsInstances: [
        new inference.TTS({ model: LIVEKIT_TTS_MODEL, voice: meta.voiceId, language: meta.language }),
        new inference.TTS({ model: LIVEKIT_TTS_FALLBACK_MODEL }),
      ],
    }),
  });
}

export default defineAgent({
  entry: async (ctx: JobContext) => {
    const meta = parseDispatchMetadata(ctx.job.metadata);
    const session = buildSession(meta);
    session.on(voice.AgentSessionEventTypes.ConversationItemAdded, (ev) => {
      const item = ev.item;
      if (!item || typeof item !== "object" || !("role" in item)) return;
      const role = (item as { role?: string }).role;
      if (role !== "user" && role !== "assistant") return;
      const text = chatMessageText(item as { content?: unknown });
      if (!text) return;
      const payload = new TextEncoder().encode(JSON.stringify({ role, text }));
      void ctx.room.localParticipant
        .publishData(payload, { reliable: true, topic: TURN_TOPIC })
        .catch(() => {});
    });
    try {
      await session.start({
        agent: new voice.Agent({ instructions: buildCallInstructions(meta) }),
        room: ctx.room,
      });
      // The agent always greets first (same as the old Deepgram flow's injected greeting).
      session.generateReply();
      await new Promise<void>((resolve) => {
        session.once(voice.AgentSessionEventTypes.Close, () => resolve());
      });
    } catch (error) {
      console.error("[ceyo-voice-agent] session failed", error);
      throw error;
    }
  },
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  cli.runApp(new ServerOptions({ agent: import.meta.filename, agentName: LIVEKIT_AGENT_NAME }));
}
