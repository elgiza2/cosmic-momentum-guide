import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const fixture = vi.hoisted(() => ({ rows: [] as Array<{ id: string; api_key: string; cooldown_until: string | null }>, writes: vi.fn(), eq: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ from: () => {
  const chain = { select: () => chain, eq: (...args: unknown[]) => { fixture.eq(...args); return chain; }, order: () => chain, limit: async () => ({ data: fixture.rows }), update: (value: unknown) => { fixture.writes(value); return chain; }, maybeSingle: async () => ({ data: fixture.rows[0] ?? null }) };
  return chain;
} }) }));
import { getProviderKeyChoice, getProviderKeyById } from "./providerKey.server";

describe("Hyperbrowser key distribution", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://db.example"); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "fixture"); vi.stubEnv("HYPERBROWSER_API_KEY", "");
    fixture.rows = [{ id: "a", api_key: "fixture-a", cooldown_until: null }, { id: "b", api_key: "fixture-b", cooldown_until: null }];
    fixture.writes.mockClear(); fixture.eq.mockClear();
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });
  it("distributes new bot sessions across the least-used candidates and stamps use", async () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValueOnce(0.9);
    expect((await getProviderKeyChoice("hyperbrowser"))?.id).toBe("a");
    expect((await getProviderKeyChoice("hyperbrowser"))?.id).toBe("b");
    expect(fixture.writes).toHaveBeenCalledTimes(2);
  });
  it("rotates past failed and cooling keys", async () => {
    const first = fixture.rows[0]; if (first) first.cooldown_until = new Date(Date.now() + 60000).toISOString();
    expect((await getProviderKeyChoice("hyperbrowser"))?.id).toBe("b");
    expect(await getProviderKeyChoice("hyperbrowser", ["fixture-b"])).toBeNull();
  });
  it("keeps a returning bot on its usable saved-profile account", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect((await getProviderKeyChoice("hyperbrowser", [], ["b"]))?.id).toBe("b");
    expect((await getProviderKeyChoice("hyperbrowser", ["fixture-b"], ["b"]))?.id).toBe("a");
  });
  it("looks up the exact bound key when reattaching a window", async () => {
    await getProviderKeyById("hyperbrowser", "a");
    expect(fixture.eq).toHaveBeenCalledWith("id", "a");
    expect(fixture.eq).toHaveBeenCalledWith("provider", "hyperbrowser");
  });
});