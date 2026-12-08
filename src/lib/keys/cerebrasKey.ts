/** @doc Server-only loader for the Cerebras API key — the base text model.
 *
 *  Cerebras serves the default chat turn because it is the fastest text path by
 *  a wide margin (measured at roughly 900 output tokens/second after the first
 *  token, against seconds-per-turn on the agent harness). Keys live in the
 *  shared `provider_api_keys` pool with provider "cerebras"; the environment
 *  variable is only a fallback so a deploy can be brought up before the row
 *  exists.
 *
 *  Load is spread across every active key: candidates are ordered by
 *  least-recently-used, and each use stamps `last_used_at` so the next request
 *  picks a different key. Failures put a key on cooldown (or mark it disabled)
 *  so the pool self-heals without a deploy.
 *  Never import this from client code.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface CerebrasKey {
  id: string;
  table: "provider_api_keys" | "env";
  api_key: string;
  failure_count: number;
  /** Set for CoArena keys: requests go to this endpoint with this model instead of Cerebras. */
  provider?: "coarena" | "cerebras" | "compat";
  /** For "compat" keys: the OpenAI-compatible endpoint and the models to try on it, in order. */
  url?: string;
  models?: string[];
  /** For "compat" keys: which free provider this is (gemini, groq, openrouter…), for logs. */
  name?: string;
}

/**
 * Free OpenAI-compatible providers tried after CoArena and before Cerebras, so one provider being
 * down, rate limited or out of quota moves the reply to the next one at once.
 * Keys come from `provider_api_keys` rows with this provider name, or from the env var.
 * Models can be overridden per provider with <NAME>_MODELS (comma separated).
 */
export const FREE_PROVIDERS = [
  { name: "gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", env: "GEMINI_API_KEY", models: ["gemini-3.8-flash", "gemini-flash-latest"] },
  { name: "groq", url: "https://api.groq.com/openai/v1/chat/completions", env: "GROQ_API_KEY", models: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"] },
  { name: "openrouter", url: "https://openrouter.ai/api/v1/chat/completions", env: "OPENROUTER_API_KEY", models: ["openrouter/free"] },
  { name: "nebius", url: "https://api.tokenfactory.nebius.com/v1/chat/completions", env: "NEBIUS_API_KEY", models: ["deepseek-ai/DeepSeek-V4.1-Flash-1017", "openai/gpt-oss-120b"] },
  { name: "mistral", url: "https://api.mistral.ai/v1/chat/completions", env: "MISTRAL_API_KEY", models: ["mistral-medium-latest", "mistral-small-latest"] },
  { name: "github", url: "https://models.github.ai/inference/chat/completions", env: "GITHUB_MODELS_TOKEN", models: ["openai/gpt-4.1", "openai/gpt-4.1-mini"] },
] as const;

function providerModels(p: (typeof FREE_PROVIDERS)[number]): string[] {
  const override = (process.env[`${p.name.toUpperCase()}_MODELS`] || "").split(",").map((m) => m.trim()).filter(Boolean);
  return override.length ? override : [...p.models];
}

/** Every free-provider key that is active and not cooling down, in FREE_PROVIDERS order. */
export async function getFreeProviderKeys(supabase: SupabaseClient | null = adminClient()): Promise<CerebrasKey[]> {
  const out: CerebrasKey[] = [];
  const now = Date.now();
  let rows: Array<Record<string, unknown>> = [];
  if (supabase) {
    const { data } = await supabase
      .from("provider_api_keys")
      .select("id,api_key,provider,cooldown_until,failure_count")
      .in("provider", FREE_PROVIDERS.map((p) => p.name))
      .eq("status", "active")
      .order("last_used_at", { ascending: true, nullsFirst: true });
    rows = (data ?? []) as Array<Record<string, unknown>>;
  }
  for (const p of FREE_PROVIDERS) {
    const base = { provider: "compat" as const, url: p.url, models: providerModels(p), name: p.name };
    const mine = rows.filter((r) => r.provider === p.name);
    for (const r of mine) {
      const api_key = String(r.api_key ?? "").trim();
      const cd = r.cooldown_until as string | null;
      if (!api_key || (cd && new Date(cd).getTime() > now)) continue;
      out.push({ id: String(r.id), table: "provider_api_keys", api_key, failure_count: Number(r.failure_count ?? 0), ...base });
    }
    const env = (process.env[p.env] || "").trim();
    if (!mine.length && env) out.push({ id: `env-${p.name}`, table: "env", api_key: env, failure_count: 0, ...base });
  }
  return out;
}

/** CoArena (OpenAI-compatible) serves the strongest model first; Cerebras keys follow as the automatic fallback. */
export const COARENA_URL = "https://coarena.ai/api/v1/chat/completions";
export const COARENA_MODEL = "gpt-6-luna";

export const CEREBRAS_BASE = "https://api.cerebras.ai/v1";

/** The only two models Cerebras serves on shared inference. */
export const CEREBRAS_MODELS = {
  /** Default for every text/agent turn (owner chose Qwen over gpt-oss for answer quality). */
  text: "qwen-3.8-27b",
  /** The only one that accepts images. */
  vision: "qwen-3.8-27b",
} as const;

function envKey(): string {
  return (process.env.CEREBRAS_API_KEY || "").trim();
}

function adminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

/** Active CoArena keys not on cooldown (primary text model). */
async function getCoarenaKeys(supabase: SupabaseClient | null): Promise<CerebrasKey[]> {
  const out: CerebrasKey[] = [];
  if (supabase) {
    const now = Date.now();
    const { data } = await supabase
      .from("provider_api_keys")
      .select("id,api_key,cooldown_until,failure_count")
      .eq("provider", "coarena")
      .eq("status", "active")
      .order("last_used_at", { ascending: true, nullsFirst: true });
    for (const r of (data ?? []) as Array<Record<string, unknown>>) {
      const api_key = String(r.api_key ?? "").trim();
      const cd = r.cooldown_until as string | null;
      if (!api_key || (cd && new Date(cd).getTime() > now)) continue;
      out.push({ id: String(r.id), table: "provider_api_keys", api_key, failure_count: Number(r.failure_count ?? 0), provider: "coarena" });
    }
  }
  const env = (process.env.COARENA_API_KEY || "").trim();
  if (!out.length && env) out.push({ id: "env-coarena", table: "env", api_key: env, failure_count: 0, provider: "coarena" });
  return out;
}

/** Every usable key: CoArena first, then the free providers, then Cerebras least-recently-used first. */
export async function getCerebrasKeys(): Promise<CerebrasKey[]> {
  const supabase = adminClient();
  const coarena = await getCoarenaKeys(supabase);
  const free = await getFreeProviderKeys(supabase).catch(() => []);
  return [...coarena, ...free, ...(await getCerebrasOnlyKeys(supabase))];
}

/** Cerebras-only keys (no CoArena): the independent backup used when the primary model returns nothing. */
export async function getCerebrasFallbackKeys(): Promise<CerebrasKey[]> {
  const supabase = adminClient();
  const free = await getFreeProviderKeys(supabase).catch(() => []);
  return [...free, ...(await getCerebrasOnlyKeys(supabase))];
}

async function getCerebrasOnlyKeys(supabase: SupabaseClient | null): Promise<CerebrasKey[]> {
  const rows: CerebrasKey[] = [];
  if (supabase) {
    const now = Date.now();
    const cooling: { until: number; key: CerebrasKey }[] = [];
    const { data } = await supabase
      .from("provider_api_keys")
      .select("id,api_key,last_used_at,cooldown_until,failure_count")
      .eq("provider", "cerebras")
      .eq("status", "active")
      .order("last_used_at", { ascending: true, nullsFirst: true });
    for (const r of (data ?? []) as Array<Record<string, unknown>>) {
      const api_key = String(r.api_key ?? "").trim();
      if (!api_key) continue;
      const cd = r.cooldown_until as string | null;
      if (cd && new Date(cd).getTime() > now) { cooling.push({ until: new Date(cd).getTime(), key: { id: String(r.id), table: "provider_api_keys", api_key, failure_count: Number(r.failure_count ?? 0) } }); continue; }
      rows.push({
        id: String(r.id),
        table: "provider_api_keys",
        api_key,
        failure_count: Number(r.failure_count ?? 0),
      });
    }
    // Only rate-limited keys left: still use them (soonest first); the request waits out Retry-After instead of failing the reply.
    if (!rows.length) rows.push(...cooling.sort((x, y) => x.until - y.until).map((c) => c.key));
  }
  if (!rows.length) {
    const key = envKey();
    if (key) rows.push({ id: "env", table: "env", api_key: key, failure_count: 0 });
  }
  return rows;
}

export async function hasCerebrasKey(): Promise<boolean> {
  return (await getCerebrasKeys()).length > 0;
}

export async function markCerebrasUse(key: CerebrasKey): Promise<void> {
  if (key.table === "env") return;
  const supabase = adminClient();
  if (!supabase) return;
  await supabase
    .from("provider_api_keys")
    .update({ last_used_at: new Date().toISOString(), failure_count: 0, last_error: null })
    .eq("id", key.id);
}

/**
 * `status` 402 means the account is out of credit, 429 means rate limited —
 * both are temporary, so the key goes on cooldown and the pool tries the next
 * one. Anything else that is not 4xx-shaped gets disabled outright.
 */
export async function markCerebrasFailure(
  key: CerebrasKey,
  status: number,
  error: string,
  retryAfterSeconds?: number,
): Promise<void> {
  if (key.table === "env") return;
  const supabase = adminClient();
  if (!supabase) return;
  const temporary = status === 402 || status === 429 || status >= 500;
  // CoArena busy (5xx) clears in seconds; its daily quota 429 resets at midnight UTC but a short cooldown re-probes cheaply.
  const cooldownSeconds = retryAfterSeconds ?? (key.provider === "coarena" || key.provider === "compat" ? (status >= 500 ? 20 : 120) : status === 429 ? 60 : 300);
  await supabase
    .from("provider_api_keys")
    .update({
      failure_count: key.failure_count + 1,
      last_error: `upstream_${status}`,
      status: temporary ? "active" : "disabled",
      cooldown_until: temporary
        ? new Date(Date.now() + cooldownSeconds * 1000).toISOString()
        : null,
    })
    .eq("id", key.id);
}
