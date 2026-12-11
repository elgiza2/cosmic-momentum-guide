import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mapNimbleSearchResults, nimbleExtract, nimbleSearch } from "./nimbleCore.server";

beforeEach(() => {
  // No Supabase pool in tests: the env key is the only key source.
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("VITE_SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("NIMBLE_API_KEY", "test-nimble-key");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const searchPayload = {
  results: [
    { title: "First", url: "https://example.com/a", description: "Alpha snippet", content: "full", metadata: {} },
    { title: "Second", url: "https://example.com/b", description: "Beta snippet" },
    { title: "Dupe", url: "https://example.com/a", description: "duplicate" },
    { title: "Bad", url: "ftp://example.com/c", description: "not http" },
  ],
};

describe("mapNimbleSearchResults", () => {
  it("maps title/url/description, dedupes and drops non-http", () => {
    expect(mapNimbleSearchResults(searchPayload)).toEqual([
      { title: "First", url: "https://example.com/a", snippet: "Alpha snippet" },
      { title: "Second", url: "https://example.com/b", snippet: "Beta snippet" },
    ]);
  });
  it("returns [] for malformed payloads", () => {
    expect(mapNimbleSearchResults(null)).toEqual([]);
    expect(mapNimbleSearchResults({})).toEqual([]);
    expect(mapNimbleSearchResults({ results: "nope" })).toEqual([]);
  });
});

describe("nimbleSearch", () => {
  it("posts lite search with bearer auth and maps results", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(searchPayload), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const out = await nimbleSearch("ceyo", 8);
    expect(out).toHaveLength(2);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://sdk.nimbleway.com/v2/search");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-nimble-key");
    expect(JSON.parse(String(init.body))).toEqual({ query: "ceyo", search_depth: "lite", max_results: 8 });
  });

  it("passes news focus and time range, and slices by offset", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(searchPayload), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const out = await nimbleSearch("ai news", 1, 1, { focus: "news", timeRange: "week" });
    expect(out).toEqual([{ title: "Second", url: "https://example.com/b", snippet: "Beta snippet" }]);
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body).toMatchObject({ focus: "news", time_range: "week", max_results: 2 });
  });

  it("returns null with no key configured (fail-soft to keyless)", async () => {
    vi.stubEnv("NIMBLE_API_KEY", "");
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(nimbleSearch("ceyo")).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns null on Nimble errors and empty results", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    await expect(nimbleSearch("ceyo")).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ results: [] }), { status: 200 })));
    await expect(nimbleSearch("ceyo")).resolves.toBeNull();
  });
});

describe("nimbleExtract", () => {
  const markdown = `# The Great Page\n\n${"Readable markdown content. ".repeat(30)}`;

  it("posts extract with render+markdown and returns title/text", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: { markdown } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const out = await nimbleExtract("https://example.com/page");
    expect(out?.title).toBe("The Great Page");
    expect(out?.text).toContain("Readable markdown");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://sdk.nimbleway.com/v2/extract");
    expect(JSON.parse(String(init.body))).toEqual({
      url: "https://example.com/page",
      render: true,
      formats: ["markdown"],
    });
  });

  it("returns null for thin markdown, errors, and no key", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: { markdown: "short" } }), { status: 200 })));
    await expect(nimbleExtract("https://example.com/page")).resolves.toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 403 })));
    await expect(nimbleExtract("https://example.com/page")).resolves.toBeNull();
    vi.stubEnv("NIMBLE_API_KEY", "");
    await expect(nimbleExtract("https://example.com/page")).resolves.toBeNull();
  });
});
