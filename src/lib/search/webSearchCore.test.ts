import { afterEach, describe, expect, it, vi } from "vitest";
import { webSearch } from "./webSearchCore.server";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

/** A fetch that never answers unless its AbortSignal fires (like a hung provider). */
function hangingFetch() {
  return vi.fn((_url: unknown, init?: { signal?: AbortSignal }) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new DOMException("The operation was aborted.", "AbortError")), { once: true });
  }));
}

describe("webSearch time-box", () => {
  it("returns quickly when every provider hangs", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("NIMBLE_API_KEY", "");
    vi.stubGlobal("fetch", hangingFetch());
    const start = Date.now();
    const result = await webSearch("Ceyo vs site:ceyo.si", 8, 0, { timeoutMs: 50 });
    expect(Date.now() - start).toBeLessThan(5000);
    expect(result.results).toEqual([]);
    expect(result.error).toMatch(/Do not retry the same search/);
  });

  it("returns DuckDuckGo results when the keyed path is unavailable", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("NIMBLE_API_KEY", "");
    vi.stubGlobal("fetch", vi.fn(async (url: unknown) => {
      if (String(url).includes("duckduckgo")) {
        return new Response(
          `<a class="result__a" href="https://example.com/page">Example title</a><a class="result__snippet" href="#">A useful snippet</a>`,
          { status: 200 },
        );
      }
      return new Response("", { status: 500 });
    }));
    const result = await webSearch("example", 8, 0, { timeoutMs: 1000 });
    expect(result.results.length).toBeGreaterThan(0);
    expect(result.results[0].url).toBe("https://example.com/page");
    expect(result.results[0].title).toBe("Example title");
  });
});
