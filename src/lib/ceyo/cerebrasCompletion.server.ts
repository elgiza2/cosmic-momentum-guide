import { CEREBRAS_MODELS, getCerebrasFallbackKeys, getCerebrasKeys } from "@/lib/keys/cerebrasKey";
import { cerebrasRequest } from "./agentLoop.server";
import { promiseTimeout } from "./promiseTimeout";

export const CHAT_MAX_WAIT_MS = 60_000;

export type CerebrasCompletion = {
  choices: Array<{
    finish_reason?: string | null;
    message: {
      content?: string | null;
      refusal?: string | null;
    };
  }>;
};

/** Route every text completion through the shared Cerebras key pool. */
export async function requestCerebrasChatCompletion(
  body: Record<string, unknown>,
  signal: AbortSignal,
  coarenaModels?: string[],
  fallbackOnly = false,
): Promise<Response> {
  // fallbackOnly: skip CoArena and use the Cerebras keys when any exist (retry of an empty reply).
  // Key-pool lookup is a Supabase query with no timeout of its own: a hung
  // pool must fail the reply fast with a clear note, never stall it silently.
  const keys = await promiseTimeout(
    (async () => {
      const fallback = fallbackOnly ? await getCerebrasFallbackKeys() : [];
      return fallback.length ? fallback : getCerebrasKeys();
    })(),
    15_000,
    "AI key lookup timed out after 15s",
  );
  // A live chat must not sit silently for minutes on a rate limit: give up after a minute with a clear message.
  return cerebrasRequest(keys, JSON.stringify({ ...body, model: CEREBRAS_MODELS.text }), signal, CHAT_MAX_WAIT_MS, undefined, coarenaModels);
}

export async function generateCerebrasChatCompletion(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  signal: AbortSignal,
): Promise<CerebrasCompletion> {
  const response = await requestCerebrasChatCompletion(
    { messages, stream: false, reasoning_effort: "low" },
    signal,
  );
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw new Error(`Cerebras completion failed (${response.status})`);
  }
  return (await response.json()) as CerebrasCompletion;
}
