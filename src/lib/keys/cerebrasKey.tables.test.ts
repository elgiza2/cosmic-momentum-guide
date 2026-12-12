import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** cerebrasKey: provider constants, env fallbacks, key ordering and failure handling. */

const fixture = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  writes: [] as unknown[],
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => {
      // Thenable chain: .eq/.in filters are honoured when the query is awaited,
      // so provider-scoped queries see only their own rows (as in the real db).
      const filters: Array<[string, unknown]> = [];
      const chain: any = {
        select: () => chain,
        eq: (col: string, val: unknown) => {
          filters.push([col, val]);
          return chain;
        },
        in: (col: string, vals: unknown[]) => {
          filters.push([col, vals]);
          return chain;
        },
        order: () => chain,
        update: (value: unknown) => {
          fixture.writes.push(value);
          return chain;
        },
        then: (resolve: (v: { data: unknown[] }) => void) => {
          let rows = fixture.rows as Array<Record<string, unknown>>;
          for (const [col, val] of filters) {
            rows = rows.filter((r) =>
              Array.isArray(val) ? val.includes(r[col]) : r[col] === val,
            );
          }
          resolve({ data: rows });
        },
      };
      return chain;
    },
  }),
}));

import {
  CEREBRAS_BASE,
  CEREBRAS_MODELS,
  COARENA_MODEL,
  COARENA_URL,
  FREE_PROVIDERS,
  getCerebrasFallbackKeys,
  getCerebrasKeys,
  getFreeProviderKeys,
  hasCerebrasKey,
  markCerebrasFailure,
  markCerebrasUse,
} from "./cerebrasKey";

beforeEach(() => {
  fixture.rows = [];
  fixture.writes = [];
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  for (const name of [
    "CEREBRAS_API_KEY", "COARENA_API_KEY", "META_API_KEY", "GEMINI_API_KEY", "GROQ_API_KEY",
    "OPENROUTER_API_KEY", "MISTRAL_API_KEY", "GITHUB_MODELS_TOKEN",
    "META_MODELS", "GEMINI_MODELS", "GROQ_MODELS", "OPENROUTER_MODELS", "MISTRAL_MODELS", "GITHUB_MODELS",
  ]) vi.stubEnv(name, "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("constants", () => {
  it("CoArena is the primary model endpoint", () => {
    expect(COARENA_URL).toBe("https://coarena.ai/api/v1/chat/completions");
    expect(COARENA_MODEL).toBe("gpt-6-luna");
  });
  it("Cerebras base and models", () => {
    expect(CEREBRAS_BASE).toBe("https://api.cerebras.ai/v1");
    expect(CEREBRAS_MODELS).toEqual({ text: "qwen-3.8-27b", vision: "qwen-3.8-27b" });
  });
  it("FREE_PROVIDERS lists Meta Model API first, then the free compat providers", () => {
    expect(FREE_PROVIDERS.map((p) => p.name)).toEqual([
      "meta",
      "gemini",
      "groq",
      "openrouter",
      "mistral",
      "github",
    ]);
  });
  it.each([
    ["meta", "META_API_KEY", ["muse-spark-1.3-contributor"]],
    ["gemini", "GEMINI_API_KEY", ["gemini-3.1-flash-lite", "gemini-2.5-flash-lite"]],
    ["groq", "GROQ_API_KEY", ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]],
    ["openrouter", "OPENROUTER_API_KEY", ["openrouter/free"]],
    ["mistral", "MISTRAL_API_KEY", ["mistral-medium-latest", "mistral-small-latest"]],
    ["github", "GITHUB_MODELS_TOKEN", ["openai/gpt-4.1", "openai/gpt-4.1-mini"]],
  ])("FREE_PROVIDERS %s uses %s with default models %s", (name, env, models) => {
    const p = FREE_PROVIDERS.find((x) => x.name === name)!;
    expect(p.env).toBe(env);
    expect([...p.models]).toEqual(models);
    expect(p.url).toMatch(/^https:\/\//);
  });
});

describe("getFreeProviderKeys — env only", () => {
  it("returns [] when nothing is configured", async () => {
    await expect(getFreeProviderKeys(null)).resolves.toEqual([]);
  });
  it("returns an env key for each configured provider, in FREE_PROVIDERS order", async () => {
    vi.stubEnv("GROQ_API_KEY", "groq-key");
    vi.stubEnv("GEMINI_API_KEY", "gemini-key");
    const keys = await getFreeProviderKeys(null);
    expect(keys.map((k) => k.name)).toEqual(["gemini", "groq"]);
    expect(keys[0]).toMatchObject({
      id: "env-gemini",
      table: "env",
      api_key: "gemini-key",
      provider: "compat",
      url: expect.stringContaining("generativelanguage.googleapis.com"),
    });
    expect(keys[1].models).toEqual(["openai/gpt-oss-120b", "openai/gpt-oss-20b"]);
  });
  it("honours a per-provider MODELS override", async () => {
    vi.stubEnv("GEMINI_API_KEY", "gemini-key");
    vi.stubEnv("GEMINI_MODELS", "gemini-2.0-flash, gemini-1.5-pro");
    const keys = await getFreeProviderKeys(null);
    expect(keys[0].models).toEqual(["gemini-2.0-flash", "gemini-1.5-pro"]);
  });
  it("ignores a blank MODELS override", async () => {
    vi.stubEnv("GEMINI_API_KEY", "gemini-key");
    vi.stubEnv("GEMINI_MODELS", "  ,  ");
    const keys = await getFreeProviderKeys(null);
    expect(keys[0].models).toEqual(["gemini-3.1-flash-lite", "gemini-2.5-flash-lite"]);
  });
  it("trims the env key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "  gemini-key  ");
    const keys = await getFreeProviderKeys(null);
    expect(keys[0].api_key).toBe("gemini-key");
  });
});

describe("getFreeProviderKeys — database rows", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://db.example");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
  });
  it("returns pool rows first, then the env fallback for the same provider", async () => {
    fixture.rows = [
      { id: "g1", api_key: "db-gemini", provider: "gemini", status: "active", cooldown_until: null, failure_count: 2 },
    ];
    vi.stubEnv("GEMINI_API_KEY", "env-gemini");
    const keys = await getFreeProviderKeys();
    // Env is last in line, reached only if the pool key fails in-request.
    expect(keys.map((k) => k.id)).toEqual(["g1", "env-gemini"]);
    expect(keys[0]).toMatchObject({ id: "g1", table: "provider_api_keys", api_key: "db-gemini", failure_count: 2 });
  });
  it("skips rows on cooldown and empty keys", async () => {
    fixture.rows = [
      { id: "g1", api_key: "cooling", provider: "gemini", status: "active", cooldown_until: new Date(Date.now() + 60000).toISOString(), failure_count: 0 },
      { id: "g2", api_key: "  ", provider: "groq", status: "active", cooldown_until: null, failure_count: 0 },
    ];
    const keys = await getFreeProviderKeys();
    expect(keys).toEqual([]);
  });
  it("uses the env key when the pool has no row for that provider", async () => {
    fixture.rows = [{ id: "g1", api_key: "db-groq", provider: "groq", status: "active", cooldown_until: null, failure_count: 0 }];
    vi.stubEnv("GEMINI_API_KEY", "env-gemini");
    const keys = await getFreeProviderKeys();
    expect(keys.map((k) => k.name)).toEqual(["gemini", "groq"]);
  });
});

describe("getCerebrasKeys / getCerebrasFallbackKeys / hasCerebrasKey — env only", () => {
  it("returns [] and hasCerebrasKey false when nothing is configured", async () => {
    await expect(getCerebrasKeys()).resolves.toEqual([]);
    await expect(getCerebrasFallbackKeys()).resolves.toEqual([]);
    await expect(hasCerebrasKey()).resolves.toBe(false);
  });
  it("returns the env Cerebras key", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "cb-key");
    await expect(getCerebrasKeys()).resolves.toEqual([
      { id: "env", table: "env", api_key: "cb-key", failure_count: 0 },
    ]);
    await expect(hasCerebrasKey()).resolves.toBe(true);
  });
  it("puts Meta Model API first, then CoArena, Cerebras, then Gemini/free providers", async () => {
    vi.stubEnv("META_API_KEY", "mr-key");
    vi.stubEnv("COARENA_API_KEY", "co-key");
    vi.stubEnv("GEMINI_API_KEY", "gemini-key");
    vi.stubEnv("CEREBRAS_API_KEY", "cb-key");
    const keys = await getCerebrasKeys();
    expect(keys.map((k) => k.name ?? k.provider ?? "cerebras")).toEqual(["meta", "coarena", "cerebras", "gemini"]);
    expect(keys[0]).toMatchObject({ id: "env-meta", provider: "compat", name: "meta", url: "https://api.meta.ai/v1/chat/completions", models: ["muse-spark-1.3-contributor"] });
    expect(keys[1]).toMatchObject({ id: "env-coarena", provider: "coarena" });
    expect(keys[2]).toMatchObject({ id: "env", table: "env" });
    expect(keys[3]).toMatchObject({ id: "env-gemini", provider: "compat", name: "gemini", models: ["gemini-3.1-flash-lite", "gemini-2.5-flash-lite"] });
  });
  it("a Meta Model API pool row leads the rotation", async () => {
    vi.stubEnv("SUPABASE_URL", "https://db.example");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    fixture.rows = [
      { id: "mr1", api_key: "db-meta", provider: "meta", status: "active", cooldown_until: null, failure_count: 0 },
      { id: "co1", api_key: "db-coarena", provider: "coarena", status: "active", cooldown_until: null, failure_count: 0 },
    ];
    const keys = await getCerebrasKeys();
    expect(keys.map((k) => k.id)).toEqual(["mr1", "co1"]);
    expect(keys[0]).toMatchObject({ table: "provider_api_keys", name: "meta" });
  });
  it("the fallback chain skips Meta Model API and CoArena", async () => {
    vi.stubEnv("META_API_KEY", "mr-key");
    vi.stubEnv("COARENA_API_KEY", "co-key");
    vi.stubEnv("GEMINI_API_KEY", "gemini-key");
    vi.stubEnv("CEREBRAS_API_KEY", "cb-key");
    const keys = await getCerebrasFallbackKeys();
    expect(keys.map((k) => k.name ?? k.provider ?? "cerebras")).toEqual(["cerebras", "gemini"]);
  });
  it("a CoArena env key comes after pool keys, not instead of them", async () => {
    vi.stubEnv("SUPABASE_URL", "https://db.example");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    fixture.rows = [
      { id: "co1", api_key: "db-coarena", provider: "coarena", status: "active", cooldown_until: null, failure_count: 0 },
    ];
    vi.stubEnv("COARENA_API_KEY", "env-coarena");
    const keys = await getCerebrasKeys();
    expect(keys.map((k) => k.id)).toEqual(["co1", "env-coarena"]);
  });
  it("a cooling Cerebras key is still returned when it is the only key", async () => {
    vi.stubEnv("SUPABASE_URL", "https://db.example");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    fixture.rows = [
      { id: "c1", api_key: "cooling", provider: "cerebras", status: "active", cooldown_until: new Date(Date.now() + 60000).toISOString(), failure_count: 1, last_used_at: null },
    ];
    // The mock chain returns the same rows for every provider query; the
    // CoArena/free-provider passes see no matching provider rows, so the
    // cooling Cerebras key is the only candidate.
    const keys = await getCerebrasKeys();
    expect(keys.map((k) => k.id)).toEqual(["c1"]);
  });
});

describe("markCerebrasUse / markCerebrasFailure — env keys are no-ops", () => {
  it("does nothing for env keys", async () => {
    const envKey = { id: "env", table: "env" as const, api_key: "k", failure_count: 0 };
    await expect(markCerebrasUse(envKey)).resolves.toBeUndefined();
    await expect(markCerebrasFailure(envKey, 500, "boom")).resolves.toBeUndefined();
    expect(fixture.writes).toHaveLength(0);
  });
});

describe("markCerebrasFailure — database keys", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://db.example");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-11T10:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const dbKey = (over: Record<string, unknown> = {}) => ({
    id: "c1",
    table: "provider_api_keys" as const,
    api_key: "k",
    failure_count: 2,
    ...over,
  });
  it("a 402 cools the key for 300s and keeps it active", async () => {
    await markCerebrasFailure(dbKey(), 402, "out of credit");
    const write = fixture.writes[0] as Record<string, unknown>;
    expect(write.failure_count).toBe(3);
    expect(write.last_error).toBe("upstream_402");
    expect(write.status).toBe("active");
    expect(write.cooldown_until).toBe("2026-12-11T10:05:00.000Z");
  });
  it("a 429 cools the key for 60s", async () => {
    await markCerebrasFailure(dbKey(), 429, "slow");
    const write = fixture.writes[0] as Record<string, unknown>;
    expect(write.status).toBe("active");
    expect(write.cooldown_until).toBe("2026-12-11T10:01:00.000Z");
  });
  it("a 500 cools the key for 300s", async () => {
    await markCerebrasFailure(dbKey(), 500, "boom");
    expect((fixture.writes[0] as Record<string, unknown>).cooldown_until).toBe(
      "2026-12-11T10:05:00.000Z",
    );
  });
  it("a 401 disables the key outright", async () => {
    await markCerebrasFailure(dbKey(), 401, "bad key");
    const write = fixture.writes[0] as Record<string, unknown>;
    expect(write.status).toBe("disabled");
    expect(write.cooldown_until).toBeNull();
  });
  it("a 403 disables the key outright", async () => {
    await markCerebrasFailure(dbKey(), 403, "forbidden");
    expect((fixture.writes[0] as Record<string, unknown>).status).toBe("disabled");
  });
  it("a Retry-After value overrides the default cooldown", async () => {
    await markCerebrasFailure(dbKey(), 429, "slow", 45);
    expect((fixture.writes[0] as Record<string, unknown>).cooldown_until).toBe(
      "2026-12-11T10:00:45.000Z",
    );
  });
  it("a CoArena 500 cools for only 20s", async () => {
    await markCerebrasFailure(dbKey({ provider: "coarena" }), 500, "busy");
    expect((fixture.writes[0] as Record<string, unknown>).cooldown_until).toBe(
      "2026-12-11T10:00:20.000Z",
    );
  });
  it("a CoArena 429 cools for 120s", async () => {
    await markCerebrasFailure(dbKey({ provider: "coarena" }), 429, "quota");
    expect((fixture.writes[0] as Record<string, unknown>).cooldown_until).toBe(
      "2026-12-11T10:02:00.000Z",
    );
  });
  it("markCerebrasUse stamps last_used_at and resets failures", async () => {
    await markCerebrasUse(dbKey());
    const write = fixture.writes[0] as Record<string, unknown>;
    expect(write.failure_count).toBe(0);
    expect(write.last_error).toBeNull();
    expect(typeof write.last_used_at).toBe("string");
  });
});
