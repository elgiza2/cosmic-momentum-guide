import { afterEach, describe, expect, it, vi } from "vitest";
import { serverWebFetch, serverWebSearch } from "./sandbox.server";

describe("serverWebFetch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });
  const ok = (body: string) => new Response(body, { status: 200 });
  const nimbleOk = (markdown: string) =>
    new Response(JSON.stringify({ data: { markdown } }), { status: 200 });

  it.each([
    "not a url",
    "",
    "://bad",
  ])("rejects an unparseable URL %j", async (url) => {
    expect(await serverWebFetch(url)).toEqual({ ok: false, output: "Invalid URL" });
  });
  it.each([
    "ftp://example.com/file",
    "file:///etc/passwd",
    "mailto:someone@example.com",
    "javascript:alert(1)",
  ])("rejects a non-http(s) URL %j", async (url) => {
    expect(await serverWebFetch(url)).toEqual({ ok: false, output: "Only http/https URLs are allowed" });
  });
  it.each([
    "http://localhost:3000/x",
    "http://localhost/x",
    "https://0.0.0.0/x",
    "https://foo.local/x",
    "https://10.0.0.1/x",
    "https://127.0.0.1/x",
    "https://192.168.1.1/x",
    "https://172.16.0.5/x",
    "https://172.31.255.255/x",
    "https://169.254.169.254/latest/meta-data/",
    "https://metadata.google.internal/x",
  ])("blocks the private host %j", async (url) => {
    expect(await serverWebFetch(url)).toEqual({ ok: false, output: "Private network addresses are blocked" });
  });
  it.each([
    "https://172.15.0.5/x",
    "https://172.32.0.5/x",
    "https://example.com/x",
    "https://8.8.8.8/x",
  ])("allows %j", async (url) => {
    vi.stubGlobal("fetch", vi.fn(async () => ok("a".repeat(100))));
    const out = await serverWebFetch(url);
    expect(out.ok).toBe(true);
  });
  it("returns the page text when the direct fetch has enough content", async () => {
    let seenUrl = "";
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      seenUrl = url;
      return ok("This is a long enough page body with more than fifty characters in it.");
    }));
    const out = await serverWebFetch("https://example.com/page");
    expect(out).toEqual({ ok: true, output: "This is a long enough page body with more than fifty characters in it." });
    expect(seenUrl).toBe("https://example.com/page");
  });
  it("falls back to Nimble extract when the page is nearly empty", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("NIMBLE_API_KEY", "test-nimble-key");
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      urls.push(url);
      if (url.startsWith("https://sdk.nimbleway.com/v2/extract")) return nimbleOk(`# Page\n\n${"Nimble returned a long enough body. ".repeat(20)}`);
      return ok("tiny");
    }));
    const out = await serverWebFetch("https://example.com/page");
    expect(out.ok).toBe(true);
    expect(out.output).toContain("Nimble returned");
    expect(urls).toEqual(["https://example.com/page", "https://sdk.nimbleway.com/v2/extract"]);
  });
  it("falls back to Nimble extract when the direct fetch fails with a status", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("NIMBLE_API_KEY", "test-nimble-key");
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      urls.push(url);
      if (url.startsWith("https://sdk.nimbleway.com/v2/extract")) return nimbleOk(`# Page\n\n${"Nimble body that is definitely long. ".repeat(20)}`);
      return new Response("blocked", { status: 403 });
    }));
    const out = await serverWebFetch("https://example.com/page");
    expect(out.ok).toBe(true);
    expect(urls).toHaveLength(2);
  });
  it("reports the last failure when both attempts fail", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    expect(await serverWebFetch("https://example.com/page")).toEqual({ ok: false, output: "Fetch failed with 500" });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down"); }));
    expect(await serverWebFetch("https://example.com/page")).toEqual({ ok: false, output: "Fetch failed: network down" });
  });
  it("reports almost-no-text when both attempts return tiny bodies", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok("tiny")));
    expect(await serverWebFetch("https://example.com/page")).toEqual({ ok: false, output: "Page returned almost no text" });
  });
  it("clips output at 8000 chars", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok("x".repeat(9000))));
    const out = await serverWebFetch("https://example.com/page");
    expect(out.ok).toBe(true);
    expect(out.output.length).toBe(8000 + "\n…[truncated]".length);
    expect(out.output.endsWith("…[truncated]")).toBe(true);
  });
  it("sends the agent user-agent and accepts plain text", async () => {
    let seenInit: RequestInit | undefined;
    vi.stubGlobal("fetch", vi.fn(async (_u: string, init: RequestInit) => {
      seenInit = init;
      return ok("a".repeat(100));
    }));
    await serverWebFetch("https://example.com/page");
    expect(seenInit?.headers).toMatchObject({ Accept: "text/plain", "User-Agent": "MegsyAgent/1.0" });
  });
});

describe("serverWebSearch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });
  it("requires a query", async () => {
    expect(await serverWebSearch("")).toEqual({ ok: false, output: "A query is required." });
    expect(await serverWebSearch("   ")).toEqual({ ok: false, output: "A query is required." });
  });
  it("searches via Nimble for a normal query", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("NIMBLE_API_KEY", "test-nimble-key");
    let seenBody: any = null;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("sdk.nimbleway.com/v2/search")) {
        seenBody = JSON.parse(String(init?.body));
        return new Response(JSON.stringify({ results: [{ title: "Gold", url: "https://gold.example/", description: "price" }] }), { status: 200 });
      }
      return new Response("", { status: 500 });
    }));
    const out = await serverWebSearch("gold price");
    expect(out.ok).toBe(true);
    expect(out.output).toContain("https://gold.example/");
    expect(seenBody).toMatchObject({ query: "gold price", search_depth: "lite" });
    expect(seenBody.focus).toBeUndefined();
  });
  it("uses Nimble news focus for news", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("NIMBLE_API_KEY", "test-nimble-key");
    let seenBody: any = null;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("sdk.nimbleway.com/v2/search")) {
        seenBody = JSON.parse(String(init?.body));
        return new Response(JSON.stringify({ results: [{ title: "News", url: "https://news.example/", description: "story" }] }), { status: 200 });
      }
      return new Response("", { status: 500 });
    }));
    const out = await serverWebSearch("gold price", true);
    expect(out.ok).toBe(true);
    expect(seenBody).toMatchObject({ focus: "news", time_range: "week" });
  });
  it("trims the query and caps it at 300 chars", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("NIMBLE_API_KEY", "test-nimble-key");
    let seenBody: any = null;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("sdk.nimbleway.com/v2/search")) {
        seenBody = JSON.parse(String(init?.body));
        return new Response(JSON.stringify({ results: [{ title: "T", url: "https://x.example/", description: "s" }] }), { status: 200 });
      }
      return new Response("", { status: 500 });
    }));
    await serverWebSearch(`  ${"q".repeat(400)}  `);
    expect(seenBody.query).toBe("q".repeat(300));
  });
  it("reports no results when every source fails", async () => {
    vi.stubEnv("NIMBLE_API_KEY", "");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    const out = await serverWebSearch("gold");
    expect(out.ok).toBe(false);
    expect(out.output).toContain("Do not retry the same search");
  });
});
