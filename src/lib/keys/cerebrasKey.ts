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
 * OpenAI-compatible providers. Meta Model API is the PRIMARY provider (owner order
 * 2026-12-12): its keys are tried before CoArena, Cerebras and the free
 * providers, and every failure falls through to them. The rest are free
 * fallbacks, so one provider being down, rate limited or out of quota moves
 * the reply to the next one at once.
 * Keys come from `provider_api_keys` rows with this provider name, or from the env var.
 * Models can be overridden per provider with <NAME>_MODELS (comma separated).
 * Gemini leads the free ones with the flash-lite models: on the free tier they
 * carry far higher daily quotas than flash (500 vs 20 requests/day), so a
 * quota-dead pool still gets answered instead of dying on the second model.
 */
export const PRIMARY_PROVIDER_NAME = "meta";
export const META_URL = "https://api.meta.ai/v1/chat/completions";
export const META_MODELS = ["muse-spark-1.3-contributor"] as const;
export const FREE_PROVIDERS = [
  { name: "meta", url: META_URL, env: "META_API_KEY", models: [...META_MODELS] },
  { name: "gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", env: "GEMINI_API_KEY", models: ["gemini-3.1-flash-lite", "gemini-2.5-flash-lite"] },
  { name: "groq", url: "https://api.groq.com/openai/v1/chat/completions", env: "GROQ_API_KEY", models: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"] },
  { name: "openrouter", url: "https://openrouter.ai/api/v1/chat/completions", env: "OPENROUTER_API_KEY", models: ["openrouter/free"] },
  { name: "mistral", url: "https://api.mistral.ai/v1/chat/completions", env: "MISTRAL_API_KEY", models: ["mistral-medium-latest", "mistral-small-latest"] },
  { name: "github", url: "https://models.github.ai/inference/chat/completions", env: "GITHUB_MODELS_TOKEN", models: ["openai/gpt-4.1", "openai/gpt-4.1-mini"] },
] as const;

/** Env vars may hold several keys, comma separated; each is its own pool entry.
 *  Sending the whole "k1,k2" string as one Bearer token just 401s. */
export function envKeys(name: string): string[] {
  return [...new Set((process.env[name] || "").split(",").map((k) => k.trim()).filter(Boolean))];
}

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
    const seen = new Set<string>();
    for (const r of mine) {
      const api_key = String(r.api_key ?? "").trim();
      const cd = r.cooldown_until as string | null;
      if (!api_key || seen.has(api_key) || (cd && new Date(cd).getTime() > now)) continue;
      seen.add(api_key);
      out.push({ id: String(r.id), table: "provider_api_keys", api_key, failure_count: Number(r.failure_count ?? 0), ...base });
    }
    // Env keys are the last fallback for this provider: they are reached when
    // every pool key failed (or is cooling down), instead of never being
    // tried because a pool row exists.
    [...new Set([...envKeys(p.env), ...(p.name === "meta" ? envKeys("MODEL_API_KEY") : [])])].forEach((api_key, i) => {
      if (!seen.has(api_key)) out.push({ id: i ? `env-${p.name}-${i + 1}` : `env-${p.name}`, table: "env", api_key, failure_count: 0, ...base });
    });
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

/** Second shared-inference model: tried when the requested Cerebras model is
 *  rejected as unknown/unavailable, so one bad model id cannot kill a reply. */
export const CEREBRAS_FALLBACK_MODEL = "gpt-oss-120b";

function adminClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.CEYO_SUPABASE_URL) || process.env.VITE_SUPABASE_URL || "https://kcrssdgsefhpzoidlhhm.supabase.co";
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.CEYO_SERVICE_ROLE_KEY);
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
    const seen = new Set<string>();
    for (const r of (data ?? []) as Array<Record<string, unknown>>) {
      const api_key = String(r.api_key ?? "").trim();
      const cd = r.cooldown_until as string | null;
      if (!api_key || seen.has(api_key) || (cd && new Date(cd).getTime() > now)) continue;
      seen.add(api_key);
      out.push({ id: String(r.id), table: "provider_api_keys", api_key, failure_count: Number(r.failure_count ?? 0), provider: "coarena" });
    }
    // Env keys last (see getFreeProviderKeys): reached after pool keys fail.
    envKeys("COARENA_API_KEY").forEach((api_key, i) => {
      if (!seen.has(api_key)) out.push({ id: i ? `env-coarena-${i + 1}` : "env-coarena", table: "env", api_key, failure_count: 0, provider: "coarena" });
    });
    return out;
  }
  envKeys("COARENA_API_KEY").forEach((api_key, i) => {
    out.push({ id: i ? `env-coarena-${i + 1}` : "env-coarena", table: "env", api_key, failure_count: 0, provider: "coarena" });
  });
  return out;
}

/** Every usable key: Meta Model API (primary) first, then CoArena, then Cerebras least-recently-used first, then the free providers (Gemini first). */
export async function getCerebrasKeys(): Promise<CerebrasKey[]> {
  const supabase = adminClient();
  // Independent pool queries: run them together instead of serially delaying
  // every reply's first token by three round trips.
  const [coarena, compat, cerebras] = await Promise.all([
    getCoarenaKeys(supabase).catch(() => [] as CerebrasKey[]),
    getFreeProviderKeys(supabase).catch(() => [] as CerebrasKey[]),
    getCerebrasOnlyKeys(supabase).catch(() => [] as CerebrasKey[]),
  ]);
  const primary = compat.filter((k) => k.name === PRIMARY_PROVIDER_NAME);
  const free = compat.filter((k) => k.name !== PRIMARY_PROVIDER_NAME);
  return [...primary, ...coarena, ...cerebras, ...free];
}

/** Fallback keys (no Meta Model API, no CoArena): Cerebras first, then the free providers — the independent backup used when the primary model returns nothing. */
export async function getCerebrasFallbackKeys(): Promise<CerebrasKey[]> {
  const supabase = adminClient();
  const [compat, cerebras] = await Promise.all([
    getFreeProviderKeys(supabase).catch(() => [] as CerebrasKey[]),
    getCerebrasOnlyKeys(supabase).catch(() => [] as CerebrasKey[]),
  ]);
  return [...cerebras, ...compat.filter((k) => k.name !== PRIMARY_PROVIDER_NAME)];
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
    const seen = new Set<string>();
    for (const r of (data ?? []) as Array<Record<string, unknown>>) {
      const api_key = String(r.api_key ?? "").trim();
      if (!api_key || seen.has(api_key)) continue;
      seen.add(api_key);
      const cd = r.cooldown_until as string | null;
      if (cd && new Date(cd).getTime() > now) { cooling.push({ until: new Date(cd).getTime(), key: { id: String(r.id), table: "provider_api_keys", api_key, failure_count: Number(r.failure_count ?? 0) } }); continue; }
      rows.push({
        id: String(r.id),
        table: "provider_api_keys",
        api_key,
        failure_count: Number(r.failure_count ?? 0),
      });
    }
    // Env keys after ready pool keys (reached when every pool key fails),
    // before cooling keys: a ready env key beats waiting out a cooldown.
    envKeys("CEREBRAS_API_KEY").forEach((api_key, i) => {
      if (!seen.has(api_key)) rows.push({ id: i ? `env-${i + 1}` : "env", table: "env", api_key, failure_count: 0 });
    });
    // Only rate-limited keys left: still use them (soonest first); the request waits out Retry-After instead of failing the reply.
    if (!rows.length) rows.push(...cooling.sort((x, y) => x.until - y.until).map((c) => c.key));
    return rows;
  }
  envKeys("CEREBRAS_API_KEY").forEach((api_key, i) => {
    rows.push({ id: i ? `env-${i + 1}` : "env", table: "env", api_key, failure_count: 0 });
  });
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
 * Key bookkeeping for a failed request. Only key/account-shaped failures
 * count against the key:
 * - 402 (out of credit), 429 (rate limited) and 5xx are temporary: cooldown.
 * - 401/403 (revoked/forbidden) cool down for 30 minutes and disable the key
 *   only after 3 strikes, so one transient WAF/geo 403 cannot permanently
 *   shrink the pool.
 * - Request-shaped errors (400/404/409/413/422/…) say nothing about the key —
 *   a malformed request or unknown model must never disable or cool down a
 *   healthy key. (Callers that marked every non-OK response used to disable
 *   pool keys on a single 400.)
 */
export async function markCerebrasFailure(
  key: CerebrasKey,
  status: number,
  error: string,
  retryAfterSeconds?: number,
): Promise<void> {
  if (key.table === "env") return;
  const auth = status === 401 || status === 403;
  const temporary = status === 402 || status === 429 || status >= 500;
  if (!auth && !temporary) return;
  const supabase = adminClient();
  if (!supabase) return;
  const failures = key.failure_count + 1;
  const disabled = auth && failures >= 3;
  // CoArena busy (5xx) clears in seconds; its daily quota 429 resets at midnight UTC but a short cooldown re-probes cheaply.
  const fallbackSeconds = auth ? 1800 : key.provider === "coarena" || key.provider === "compat" ? (status >= 500 ? 20 : 120) : status === 429 ? 60 : 300;
  // A provider Retry-After can be hours (daily quota); cap it so the key is
  // re-probed within the hour instead of vanishing from the pool all day.
  const cooldownSeconds = retryAfterSeconds && Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
    ? Math.min(retryAfterSeconds, 3600)
    : fallbackSeconds;
  await supabase
    .from("provider_api_keys")
    .update({
      failure_count: failures,
      last_error: `upstream_${status}`,
      status: disabled ? "disabled" : "active",
      cooldown_until: disabled ? null : new Date(Date.now() + cooldownSeconds * 1000).toISOString(),
    })
    .eq("id", key.id);
}
