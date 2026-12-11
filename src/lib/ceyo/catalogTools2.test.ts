import { afterEach, describe, expect, it, vi } from "vitest";
import { catalogTools } from "./catalogTools.server";

const deepResearchMocks = vi.hoisted(() => ({ streamDeepResearch: vi.fn() }));
vi.mock("@/lib/research/deepResearchCore", () => deepResearchMocks);
const readUrlMocks = vi.hoisted(() => ({ readUrl: vi.fn() }));
vi.mock("@/lib/search/readUrlCore", () => readUrlMocks);

const byName = (name: string) => catalogTools().find((t) => t.name === name)!;

describe("catalogTools list", () => {
  it("has 34 tools with unique names", () => {
    const tools = catalogTools();
    expect(tools).toHaveLength(34);
    const names = tools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it("covers the expected tool names", () => {
    const names = catalogTools().map((t) => t.name);
    for (const expected of [
      "read_url", "github_repo", "github_search", "package_info", "stackoverflow_search", "arxiv_search", "deep_research",
      "hacker_news", "mermaid_diagram", "dispatch_webhook", "dictionary", "country_info", "public_holidays",
      "web_archive", "ip_lookup", "dns_lookup", "book_search", "prayer_times", "quran_ayah", "earthquakes",
      "universities", "crossref_search", "pubmed_search", "npm_search", "crate_info", "github_user",
      "recipe_search", "food_barcode", "tv_show", "app_store_search", "sunrise_sunset", "wikidata_search",
      "shorten_url", "air_quality",
    ]) expect(names).toContain(expected);
  });
  it("every tool has a function spec, an entry and a run function", () => {
    for (const t of catalogTools()) {
      expect((t.def as { type: string }).type).toBe("function");
      expect((t.def as { function: { name: string } }).function.name).toBe(t.name);
      expect(t.entry.name).toBe(t.name);
      expect(t.entry.category.length).toBeGreaterThan(0);
      expect(t.entry.keywords.length).toBeGreaterThan(0);
      expect(t.entry.description.length).toBeGreaterThan(0);
      expect(typeof t.run).toBe("function");
    }
  });
  it("every tool's entry matches its spec description", () => {
    for (const t of catalogTools()) {
      expect((t.def as { function: { description: string } }).function.description).toBe(t.entry.description);
    }
  });
  it("includes Arabic keywords for discovery", () => {
    const read = byName("read_url");
    expect(read.entry.keywords).toContain("اقرأ");
    expect(byName("prayer_times").entry.keywords).toContain("صلاة");
  });
});

describe("catalogTools runs (mocked fetch)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const text = (body: string, status = 200) => new Response(body, { status });

  it("read_url reads through the shared Nimble-backed core and clips long pages", async () => {
    readUrlMocks.readUrl.mockResolvedValue({ url: "https://example.com/page", title: "Page", text: "x".repeat(20000) });
    const out = await byName("read_url").run({ url: "https://example.com/page" });
    expect(readUrlMocks.readUrl).toHaveBeenCalledWith("https://example.com/page", 15000);
    expect(out).toContain("# Page");
    expect(out.length).toBeLessThanOrEqual(15000 + 15);
    expect(out).toContain("…[truncated]");
    await expect(byName("read_url").run({ url: "not a url" })).rejects.toThrow();
    await expect(byName("read_url").run({ url: "http://localhost/x" })).rejects.toThrow("Use a public website URL");
  });
  it("read_url throws when reading fails", async () => {
    readUrlMocks.readUrl.mockResolvedValue({ url: "https://example.com", title: "", text: "", error: "HTTP 500" });
    await expect(byName("read_url").run({ url: "https://example.com" })).rejects.toThrow("HTTP 500");
  });
  it("github_repo validates the repo format and maps the info view", async () => {
    await expect(byName("github_repo").run({ repo: "not-a-repo" })).rejects.toThrow();
    vi.stubGlobal("fetch", vi.fn(async () => json({ full_name: "o/r", description: "d", stargazers_count: 5, forks_count: 2, language: "TS", license: { spdx_id: "MIT" }, pushed_at: "2026-01-01", html_url: "https://github.com/o/r" })));
    const out = JSON.parse(await byName("github_repo").run({ repo: "o/r" }));
    expect(out).toEqual({ name: "o/r", description: "d", stars: 5, forks: 2, language: "TS", license: "MIT", updated: "2026-01-01", url: "https://github.com/o/r" });
  });
  it("github_repo maps issues and releases", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("/issues")) return json([{ number: 1, title: "Bug", state: "open", html_url: "https://github.com/o/r/issues/1" }]);
      return json([{ tag_name: "v1.0", name: "Release", published_at: "2026-01-01" }]);
    }));
    const issues = JSON.parse(await byName("github_repo").run({ repo: "o/r", view: "issues" }));
    expect(issues).toEqual([{ n: 1, title: "Bug", state: "open", url: "https://github.com/o/r/issues/1" }]);
    const releases = JSON.parse(await byName("github_repo").run({ repo: "o/r", view: "releases" }));
    expect(releases).toEqual([{ tag: "v1.0", name: "Release", date: "2026-01-01" }]);
  });
  it("github_search returns starred repos", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ items: [{ full_name: "a/b", stargazers_count: 10, description: "d", html_url: "https://github.com/a/b" }] })));
    const out = JSON.parse(await byName("github_search").run({ query: "cats" }));
    expect(out).toEqual([{ repo: "a/b", stars: 10, description: "d", url: "https://github.com/a/b" }]);
    await expect(byName("github_search").run({ query: "" })).rejects.toThrow();
  });
  it("package_info handles npm and PyPI", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("pypi.org")) return json({ info: { name: "requests", version: "2.0", summary: "s", home_page: "https://x", requires_python: ">=3.8" } });
      return json({ name: "react", version: "19.0", description: "d", license: "MIT", homepage: "https://react.dev", dependencies: { a: "1", b: "2" } });
    }));
    const npm = JSON.parse(await byName("package_info").run({ name: "react" }));
    expect(npm).toEqual({ name: "react", version: "19.0", description: "d", license: "MIT", homepage: "https://react.dev", dependencies: ["a", "b"] });
    const pypi = JSON.parse(await byName("package_info").run({ name: "requests", registry: "pypi" }));
    expect(pypi.name).toBe("requests");
    expect(pypi.version).toBe("2.0");
    await expect(byName("package_info").run({ name: "bad name!" })).rejects.toThrow();
  });
  it("stackoverflow_search maps answers", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ items: [{ title: "Why?", is_answered: true, score: 3, link: "https://stackoverflow.com/q/1" }] })));
    const out = JSON.parse(await byName("stackoverflow_search").run({ query: "error" }));
    expect(out).toEqual([{ title: "Why?", answered: true, score: 3, url: "https://stackoverflow.com/q/1" }]);
  });
  it("arxiv_search parses entries", async () => {
    const xml = `<feed><entry><title>  A Paper </title><published>2026-01-01</published><summary>Short summary</summary><id>http://arxiv.org/abs/1</id></entry></feed>`;
    vi.stubGlobal("fetch", vi.fn(async () => text(xml)));
    const out = JSON.parse(await byName("arxiv_search").run({ query: "cats" }));
    expect(out[0].title).toBe("A Paper");
    expect(out[0].url).toBe("http://arxiv.org/abs/1");
  });
  it("hacker_news falls back to the item link", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ hits: [{ title: "HN", points: 5, url: null, objectID: "123", created_at: "2026-01-01" }] })));
    const out = JSON.parse(await byName("hacker_news").run({ query: "ai" }));
    expect(out[0].url).toBe("https://news.ycombinator.com/item?id=123");
  });
  it("mermaid_diagram returns the image URL on 200 and throws otherwise", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 200 })));
    const out = JSON.parse(await byName("mermaid_diagram").run({ code: "graph TD; A-->B;" }));
    expect(out.image_url).toContain("https://mermaid.ink/img/");
    expect(out.instruction).toContain("markdown image");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 400 })));
    await expect(byName("mermaid_diagram").run({ code: "graph TD; A-->B;" })).rejects.toThrow("syntax error");
    await expect(byName("mermaid_diagram").run({ code: "x" })).rejects.toThrow();
  });
  it("dispatch_webhook posts JSON and reports the status", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
      seen = { url, init };
      return text("ok", 200);
    }));
    const out = JSON.parse(await byName("dispatch_webhook").run({ url: "https://hooks.example.com/x", payload: { hello: "world" } }));
    expect(out).toEqual({ status: 200, ok: true, body: "ok" });
    expect(seen!.init.method).toBe("POST");
    expect(seen!.init.body).toBe(JSON.stringify({ hello: "world" }));
    await expect(byName("dispatch_webhook").run({ url: "not-a-url", payload: {} })).rejects.toThrow();
  });
  it("dictionary returns the first entry's meanings", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json([{ meanings: [{ partOfSpeech: "noun" }] }])));
    const out = await byName("dictionary").run({ word: "cat" });
    expect(out).toContain("noun");
  });
  it("country_info returns the first match", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json([{ name: { common: "Egypt" }, capital: ["Cairo"] }])));
    const out = JSON.parse(await byName("country_info").run({ name: "Egypt" }));
    expect(out.name.common).toBe("Egypt");
    await expect(byName("country_info").run({ name: "E" })).rejects.toThrow();
  });
  it("public_holidays validates the country code and uppercases it", async () => {
    let seenUrl = "";
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      seenUrl = url;
      return json([{ date: "2026-01-01", localName: "عيد", name: "New Year" }]);
    }));
    const out = JSON.parse(await byName("public_holidays").run({ country: "eg", year: 2026 }));
    expect(seenUrl).toContain("/2026/EG");
    expect(out).toEqual([{ date: "2026-01-01", name: "عيد", english: "New Year" }]);
    await expect(byName("public_holidays").run({ country: "EGY" })).rejects.toThrow();
  });
  it("web_archive returns the closest snapshot or available:false", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ archived_snapshots: { closest: { url: "https://web.archive.org/x", timestamp: "20260101" } } })));
    expect(JSON.parse(await byName("web_archive").run({ url: "https://example.com" })).url).toContain("web.archive.org");
    vi.stubGlobal("fetch", vi.fn(async () => json({})));
    expect(JSON.parse(await byName("web_archive").run({ url: "https://example.com" }))).toEqual({ available: false });
  });
  it("ip_lookup validates the IP and dns_lookup defaults to A records", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("ipwho.is")) return json({ ip: "1.2.3.4", country: "Egypt" });
      return json({ Answer: [{ data: "1.2.3.4" }] });
    }));
    expect(JSON.parse(await byName("ip_lookup").run({ ip: "1.2.3.4" })).country).toBe("Egypt");
    await expect(byName("ip_lookup").run({ ip: "not-an-ip" })).rejects.toThrow();
    expect(JSON.parse(await byName("dns_lookup").run({ domain: "example.com" }))).toEqual(["1.2.3.4"]);
    await expect(byName("dns_lookup").run({ domain: "x" })).rejects.toThrow();
  });
  it("book_search maps Open Library docs", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ docs: [{ title: "Dune", author_name: ["Frank Herbert"], first_publish_year: 1965, key: "/works/1" }] })));
    const out = JSON.parse(await byName("book_search").run({ query: "dune" }));
    expect(out).toEqual([{ title: "Dune", author: "Frank Herbert", year: 1965, url: "https://openlibrary.org/works/1" }]);
  });
  it("prayer_times maps timings, quran_ayah handles ayah vs surah", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("aladhan")) return json({ data: { timings: { Fajr: "05:00" }, date: { readable: "11 Dec 2026", hijri: { date: "01-01-1448" } } } });
      if (url.includes("ayah")) return json({ data: { surah: { name: "Al-Baqarah" }, numberInSurah: 255, text: "آية الكرسي" } });
      return json({ data: { name: "Al-Fatiha", ayahs: [{ text: "بسم الله" }] } });
    }));
    const prayer = JSON.parse(await byName("prayer_times").run({ city: "Cairo, Egypt" }));
    expect(prayer.timings.Fajr).toBe("05:00");
    expect(prayer.hijri).toBe("01-01-1448");
    const ayah = JSON.parse(await byName("quran_ayah").run({ ref: "2:255" }));
    expect(ayah.text).toBe("آية الكرسي");
    const surah = JSON.parse(await byName("quran_ayah").run({ ref: "1" }));
    expect(surah.ayahs).toEqual(["بسم الله"]);
  });
  it("earthquakes falls back to the week feed for a bad period", async () => {
    let seenUrl = "";
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      seenUrl = url;
      return json({ features: [{ properties: { place: "Cairo", mag: 4.5, time: 1765400000000 } }] });
    }));
    const out = JSON.parse(await byName("earthquakes").run({ period: "year" }));
    expect(seenUrl).toContain("significant_week.geojson");
    expect(out[0].place).toBe("Cairo");
    expect(out[0].mag).toBe(4.5);
  });
  it("air_quality throws when the city is not found", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ results: [] })));
    await expect(byName("air_quality").run({ city: "Nowhere" })).rejects.toThrow("City not found");
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("geocoding-api")) return json({ results: [{ name: "Cairo", country: "Egypt", latitude: 30, longitude: 31 }] });
      return json({ current: { european_aqi: 42 }, current_units: { european_aqi: "index" } });
    }));
    const out = JSON.parse(await byName("air_quality").run({ city: "Cairo" }));
    expect(out.place).toBe("Cairo, Egypt");
    expect(out.current.european_aqi).toBe(42);
  });
  it("shorten_url returns the provider response and sunrise_sunset parses coords", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("is.gd")) return json({ shorturl: "https://is.gd/abc" });
      return json({ results: { sunrise: "05:00", sunset: "17:00" } });
    }));
    expect(JSON.parse(await byName("shorten_url").run({ url: "https://example.com/very/long" })).shorturl).toBe("https://is.gd/abc");
    const sun = JSON.parse(await byName("sunrise_sunset").run({ coords: "30,31" }));
    expect(sun.sunrise).toBe("05:00");
  });
  it("simple tools validate their input length", async () => {
    await expect(byName("prayer_times").run({ city: "" })).rejects.toThrow();
    await expect(byName("quran_ayah").run({ ref: "x".repeat(201) })).rejects.toThrow();
  });
  it("deep_research consumes the SSE report and appends cited sources", async () => {
    const sse = [
      `data: ${JSON.stringify({ type: "response.output_text.delta", delta: "# Cats\n\nCats sleep a lot." })}\n\n`,
      `data: ${JSON.stringify({ type: "response.output_text.annotation.added", annotation: { type: "url_citation", url: "https://example.com/cats", title: "All about cats" } })}\n\n`,
      "data: [DONE]\n\n",
    ].join("");
    deepResearchMocks.streamDeepResearch.mockResolvedValueOnce(new Response(sse, { status: 200 }));
    const out = await byName("deep_research").run({ query: "why do cats sleep so much" });
    expect(deepResearchMocks.streamDeepResearch).toHaveBeenCalledWith({ query: "why do cats sleep so much", depth: "pro" });
    expect(out).toContain("# Cats");
    expect(out).toContain("Cats sleep a lot.");
    expect(out).toContain("Sources:");
    expect(out).toContain("[All about cats](https://example.com/cats)");
  });
  it("deep_research surfaces the endpoint error and a failed stream", async () => {
    deepResearchMocks.streamDeepResearch.mockResolvedValueOnce(new Response(JSON.stringify({ error: "Deep Research is not configured" }), { status: 500 }));
    await expect(byName("deep_research").run({ query: "cats" })).rejects.toThrow("Deep Research is not configured");
    const failed = `data: ${JSON.stringify({ type: "response.failed", error: { message: "Deep Research was filtered." } })}\n\n`;
    deepResearchMocks.streamDeepResearch.mockResolvedValueOnce(new Response(failed, { status: 200 }));
    await expect(byName("deep_research").run({ query: "cats" })).rejects.toThrow("Deep Research was filtered.");
    await expect(byName("deep_research").run({ query: "x" })).rejects.toThrow();
  });
});
