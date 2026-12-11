import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** webSearch: Nimble keyed path first, keyless Brave/DDG/News fallback. */

const pool = vi.hoisted(() => ({
  nextKey: null as { id: string; api_key: string } | null | "error",
  rpcCalls: [] as string[],
}));
const fakeClient = {
  rpc: async (name: string, _args?: unknown) => {
    pool.rpcCalls.push(name);
    if (name === "next_provider_key") {
      if (pool.nextKey === "error") return { data: null, error: { message: "pool down" } };
      return { data: pool.nextKey ? [pool.nextKey] : [], error: null };
    }
    return { data: null, error: null };
  },
};
vi.mock("@supabase/supabase-js", () => ({ createClient: () => fakeClient }));

import { webSearch } from "./webSearchCore.server";

const youJson = {
  results: [
    { title: "First", url: "https://a.example/1", snippet: "Alpha snippet" },
    { title: "Second", url: "https://b.example/2", description: "Beta description" },
    { title: "First", url: "https://a.example/1", snippet: "duplicate url" },
    { url: "https://c.example/3" },
    { title: "No URL here" },
  ],
};

const newsRss = `<?xml version="1.0"?><rss><channel>
<item><title>News One</title><link>https://news.example/1</link><source>Wire</source><pubDate>Fri, 11 Dec 2026</pubDate><description>First story</description></item>
<item><title>News Two</title><link>https://news.example/2</link><source>Wire</source><pubDate>Fri, 11 Dec 2026</pubDate><description>Second story</description></item>
</channel></rss>`;

function routeFetch(impl: (url: string, init?: unknown) => Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn(impl));
}

beforeEach(() => {
  pool.nextKey = null;
  pool.rpcCalls = [];
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("NIMBLE_API_KEY", "");
  routeFetch(async () => new Response("", { status: 500 }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("webSearch — empty query", () => {
  it("returns an empty-query error without fetching", async () => {
    const fetchMock = vi.fn(async () => new Response("", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(webSearch("")).resolves.toEqual({ results: [], error: "empty query" });
    await expect(webSearch("   ")).resolves.toEqual({ results: [], error: "empty query" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("webSearch — Nimble keyed path", () => {
  beforeEach(() => {
    vi.stubEnv("NIMBLE_API_KEY", "test-nimble-key");
  });

  it("returns Nimble results before touching keyless sources", async () => {
    const seen: string[] = [];
    routeFetch(async (url) => {
      seen.push(url);
      if (url.includes("sdk.nimbleway.com/v2/search")) {
        return new Response(JSON.stringify({
          results: [
            { title: "First", url: "https://a.example/1", description: "Alpha snippet" },
            { title: "Second", url: "https://b.example/2", description: "Beta description" },
          ],
        }), { status: 200 });
      }
      return new Response("", { status: 500 });
    });
    const out = await webSearch("cats", 8);
    expect(out.error).toBeUndefined();
    expect(out.results).toEqual([
      { title: "First", url: "https://a.example/1", snippet: "Alpha snippet" },
      { title: "Second", url: "https://b.example/2", snippet: "Beta description" },
    ]);
    expect(seen).toHaveLength(1);
  });

  it("falls back to keyless sources when Nimble errors", async () => {
    routeFetch(async (url) => {
      if (url.includes("sdk.nimbleway.com")) return new Response("unauthorized", { status: 401 });
      if (url.includes("news.google.com")) return new Response(newsRss, { status: 200 });
      return new Response("", { status: 500 });
    });
    const out = await webSearch("cats", 2);
    expect(out.results.map((r) => r.title)).toEqual(["News One", "News Two"]);
  });

  it("falls back to keyless sources when Nimble returns nothing", async () => {
    routeFetch(async (url) => {
      if (url.includes("sdk.nimbleway.com")) return new Response(JSON.stringify({ results: [] }), { status: 200 });
      if (url.includes("news.google.com")) return new Response(newsRss, { status: 200 });
      return new Response("", { status: 500 });
    });
    const out = await webSearch("cats", 1);
    expect(out.results).toHaveLength(1);
    expect(out.results[0].url).toBe("https://news.example/1");
  });
});

describe("webSearch — keyless fallback (no server credentials)", () => {
  it("merges Google News results when Brave and DuckDuckGo return nothing", async () => {
    routeFetch(async (url) => {
      if (url.includes("news.google.com")) return new Response(newsRss, { status: 200 });
      if (url.includes("search.brave.com")) return new Response("", { status: 200 });
      return new Response("", { status: 200 });
    });
    const out = await webSearch("cats", 5);
    expect(out.results).toHaveLength(2);
    expect(out.results[0]).toEqual({
      title: "News One",
      url: "https://news.example/1",
      snippet: "Wire · Fri, 11 Dec 2026 · First story",
    });
    expect(out.results[1].title).toBe("News Two");
  });
  it("parses Brave HTML results", async () => {
    const braveHtml = `<div class="snippet web" data-type="web"><a href="https://brave.example/a"><div class="title">Brave Title</div></a><div class="content snippet">Brave snippet text</div></div>`;
    routeFetch(async (url) => {
      if (url.includes("search.brave.com")) return new Response(braveHtml, { status: 200 });
      if (url.includes("news.google.com")) return new Response("<rss></rss>", { status: 200 });
      return new Response("", { status: 200 });
    });
    const out = await webSearch("cats", 5);
    expect(out.results[0]).toEqual({
      title: "Brave Title",
      url: "https://brave.example/a",
      snippet: "Brave snippet text",
    });
  });
  it("parses DuckDuckGo HTML results and unwraps /l/?uddg links", async () => {
    const ddgHtml = `<a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fddg.example%2Fpage">DDG Title</a><a class="result__snippet" href="#">DDG snippet</a>`;
    routeFetch(async (url) => {
      if (url.includes("html.duckduckgo.com")) return new Response(ddgHtml, { status: 200 });
      if (url.includes("news.google.com")) return new Response("<rss></rss>", { status: 200 });
      return new Response("", { status: 200 });
    });
    const out = await webSearch("cats", 5);
    expect(out.results).toContainEqual({
      title: "DDG Title",
      url: "https://ddg.example/page",
      snippet: "DDG snippet",
    });
  });
  it("dedupes across sources and caps at count", async () => {
    routeFetch(async (url) => {
      if (url.includes("news.google.com")) return new Response(newsRss, { status: 200 });
      return new Response("", { status: 200 });
    });
    const out = await webSearch("cats", 1);
    expect(out.results).toHaveLength(1);
  });
  it("reports a clear error when every keyless source is empty", async () => {
    routeFetch(async () => new Response("", { status: 200 }));
    const out = await webSearch("cats", 5);
    expect(out.results).toEqual([]);
    expect(out.error).toContain("Web search found nothing in time");
    expect(out.error).toContain("Do not retry the same search");
  });
  it("reports a Brave 429 as no results, not a crash", async () => {
    routeFetch(async (url) => {
      if (url.includes("search.brave.com")) return new Response("slow", { status: 429 });
      if (url.includes("news.google.com")) return new Response(newsRss, { status: 200 });
      return new Response("", { status: 200 });
    });
    const out = await webSearch("cats", 2);
    expect(out.results).toHaveLength(2);
  });
});
