/**
 * LiveKit voice agent worker: `ceyo-voice-agent`.
 *
 * Long-running process — run with `bun run agent:livekit` (Node >= 22.6, erasable
 * TS only, no build step). It does NOT run inside the serverless app: deploy it
 * on an always-on host (VPS / Fly.io / LiveKit Cloud managed agents).
 *
 * Flow: the token endpoint embeds the call metadata in the agent dispatch; this
 * worker reads `ctx.job.metadata`, builds an AgentSession on LiveKit Inference
 * (STT/TTS, no per-provider keys), greets first, and publishes every turn
 * as a data packet on topic `ceyo-turns` so the browser can feed call follow-up.
 *
 * Voice answers come from Ceyo's own agent loop (`runAgentLoop`, Cerebras pool
 * + CoArena only — no new provider): the session's LLM is a small custom
 * `llm.LLM` plugin (`CeyoLoopLLM`) that turns each LiveKit chat context into
 * one loop run and speaks the loop's final text. If the loop fails, the session
 * falls back to the LiveKit Inference LLM (the previous voice LLM — no new
 * provider), exactly like the STT/TTS fallback adapters in this file.
 *
 * Tool set wired into the voice loop (exact):
 *   allowed — web_search, news_search, read_url (read/search only).
 *   disabled — everything else runAgentLoop registers (see
 *   VOICE_LOOP_DISABLED_TOOLS: run_code, file_editor, git, browser,
 *   export_file, find_tools, find_skills, load_skill, ...). No `extras` are
 *   passed, so no workspace tool (message_person, save_file, create_bot, ...)
 *   ever reaches the model. Memory (list_memories / remember) is NOT wired:
 *   the dispatch metadata carries no owner/bot id and the worker has no
 *   owner-scoped DB client — wiring it needs owner + bot id in the dispatch
 *   (token.server.ts and the /api/livekit-call route) plus a memory-only
 *   workspaceTools filter.
 *
 * Deployment verification is PENDING: the worker's published deployment is not
 * confirmed from this repo, so none of this is verified live. The worker host
 * also needs the pool env for runAgentLoop (SUPABASE_URL +
 * SUPABASE_SERVICE_ROLE_KEY for the provider_api_keys pool, or the env
 * fallbacks CEREBRAS_API_KEY / COARENA_API_KEY); without them the loop throws
 * "AI is not configured" and the call falls back to the Inference LLM.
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
  type LivekitCallMetadata,
} from "./session";

const TURN_TOPIC = "ceyo-turns";

/** Voice turns get a small step budget: a spoken answer must arrive fast. */
export const VOICE_LOOP_MAX_STEPS = 4;
/** Whole-turn wall clock for one loop run (model steps + tools). */
export const VOICE_LOOP_DEADLINE_MS = 90_000;

/**
 * The only tools the voice loop may call: read/search the web. No purchases,
 * no messages to other people, no writes of any kind.
 */
export const VOICE_LOOP_ALLOWED_TOOLS = ["web_search", "news_search", "read_url"] as const;

/**
 * Every other tool runAgentLoop registers is switched off for voice turns.
 * The loop also receives no `extras`, so workspace tools never exist here at
 * all — this set is the second lock on the same door.
 * (Base: run_code. Computer: prepare_media, search_stock_media, analyze_media,
 * transcribe_words, inspect_media, make_promo_video, file_editor, grep_code,
 * code_outline, git, update_plan, find_tools, find_skills, load_skill.
 * Owner-gated: create_video_montage, create_voiceover, create_full_video,
 * create_motion_video, generate_pdf, render_html_video, export_file,
 * export_project_zip. Browser: browser.)
 */
export const VOICE_LOOP_DISABLED_TOOLS: ReadonlySet<string> = new Set([
  "run_code",
  "prepare_media", "search_stock_media", "analyze_media", "transcribe_words",
  "inspect_media", "make_promo_video", "file_editor", "grep_code",
  "code_outline", "git", "update_plan", "find_tools", "find_skills",
  "load_skill",
  "create_video_montage", "create_voiceover", "create_full_video",
  "create_motion_video", "generate_pdf", "render_html_video", "export_file",
  "export_project_zip",
  "browser",
]);

/** The exact loop options every voice turn runs with. */
export function voiceLoopOptions(): { maxSteps: number; deadlineMs: number; disabledTools: Set<string> } {
  return { maxSteps: VOICE_LOOP_MAX_STEPS, deadlineMs: VOICE_LOOP_DEADLINE_MS, disabledTools: new Set(VOICE_LOOP_DISABLED_TOOLS) };
}

/**
 * Split a LiveKit chat context into the loop's system prompt + history.
 * Only text messages count; function calls and empty items are skipped, and
 * the first system/developer message becomes the system prompt (the loop
 * prepends it itself, so it must not also appear in the history).
 */
export function chatContextToLoopMessages(chatCtx: { items: readonly unknown[] }): {
  system: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
} {
  let system = "";
  const history: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const item of chatCtx.items ?? []) {
    if (!item || typeof item !== "object") continue;
    const msg = item as { type?: unknown; role?: unknown; textContent?: unknown };
    if (msg.type !== "message" || typeof msg.role !== "string") continue;
    const text = typeof msg.textContent === "string" ? msg.textContent.trim() : "";
    if (!text) continue;
    if (msg.role === "system" || msg.role === "developer") {
      if (!system) system = text;
      continue;
    }
    if (msg.role === "user" || msg.role === "assistant") history.push({ role: msg.role, content: text });
  }
  return { system, history };
}

export type VoiceLoopRunner = (input: {
  system: string;
  history: Array<{ role: string; content?: string | null }>;
  signal: AbortSignal;
}) => Promise<string>;

/**
 * The real runner: one runAgentLoop call on the existing Cerebras/CoArena
 * pool (the loop does its own key lookup — no new provider, no new keys).
 * Imported lazily so the heavy server graph loads only when a voice turn
 * actually needs the loop, never at worker boot.
 */
export async function defaultVoiceLoopRunner(input: {
  system: string;
  history: Array<{ role: string; content?: string | null }>;
  signal: AbortSignal;
}): Promise<string> {
  const { runAgentLoop } = await import("../ceyo/agentLoop.server");
  const opts = voiceLoopOptions();
  return runAgentLoop(input.system, input.history, () => {}, input.signal, async () => [], {
    maxSteps: opts.maxSteps,
    deadlineMs: opts.deadlineMs,
    disabledTools: opts.disabledTools,
  });
}

type VoiceLoopConnOptions = NonNullable<Parameters<llm.LLM["chat"]>[0]["connOptions"]>;
const DEFAULT_VOICE_LOOP_CONN_OPTIONS: VoiceLoopConnOptions = { maxRetry: 0, retryIntervalMs: 2000, timeoutMs: 10000 };

/**
 * One loop run as a LiveKit LLM stream: the loop's final text is the only
 * chunk. A thrown loop error propagates (the base stream emits it on the LLM
 * instance) so the session's FallbackAdapter can try the Inference LLM.
 * Note the adapter's attempt timeout is not enforced here: the loop run is
 * bounded by its own deadlineMs (VOICE_LOOP_DEADLINE_MS) instead.
 */
class CeyoLoopLLMStream extends llm.LLMStream {
  private readonly meta: LivekitCallMetadata;
  private readonly runLoop: VoiceLoopRunner;

  constructor(
    owner: CeyoLoopLLM,
    opts: { chatCtx: llm.ChatContext; connOptions: VoiceLoopConnOptions; meta: LivekitCallMetadata; runLoop: VoiceLoopRunner },
  ) {
    super(owner, { chatCtx: opts.chatCtx, connOptions: opts.connOptions });
    this.meta = opts.meta;
    this.runLoop = opts.runLoop;
  }

  protected async run(): Promise<void> {
    const { system, history } = chatContextToLoopMessages(this.chatCtx);
    const answer = await this.runLoop({
      system: system || buildCallInstructions(this.meta),
      history,
      signal: this.abortController.signal,
    });
    const text = answer.trim();
    if (!text) return;
    this.queue.put({ id: crypto.randomUUID(), delta: { role: "assistant", content: text } });
  }
}

/**
 * The voice agent's LLM: Ceyo's own agent loop on the Cerebras/CoArena pool.
 * The session speaks the loop's final text; the loop's own tool calls never
 * reach the LiveKit session as tool calls.
 */
export class CeyoLoopLLM extends llm.LLM {
  private readonly meta: LivekitCallMetadata;
  private readonly runLoop: VoiceLoopRunner;

  constructor(meta: LivekitCallMetadata, runLoop: VoiceLoopRunner = defaultVoiceLoopRunner) {
    super();
    this.meta = meta;
    this.runLoop = runLoop;
  }

  label(): string {
    return "ceyo-agent-loop";
  }

  get model(): string {
    return "ceyo-pool";
  }

  get provider(): string {
    return "ceyo";
  }

  chat(args: Parameters<llm.LLM["chat"]>[0]): llm.LLMStream {
    return new CeyoLoopLLMStream(this, {
      chatCtx: args.chatCtx,
      connOptions: args.connOptions ?? DEFAULT_VOICE_LOOP_CONN_OPTIONS,
      meta: this.meta,
      runLoop: this.runLoop,
    });
  }
}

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
        // Voice answers come from Ceyo's agent loop on the Cerebras/CoArena
        // pool (read/search tools only, small step budget); the Inference
        // LLM below is only the fallback when the loop fails — no new provider.
        new CeyoLoopLLM(meta),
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
