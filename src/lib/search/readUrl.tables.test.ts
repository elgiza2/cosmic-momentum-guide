import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const guard = vi.hoisted(() => ({
  resolve: null as unknown,
  fetchImpl: null as unknown,
}));
const nimble = vi.hoisted(() => ({ extract: null as unknown }));
vi.mock("./nimbleCore.server", () => ({
  nimbleExtract: async () => nimble.extract,
}));
vi.mock("./ssrfGuard", () => ({
  BROWSER_UA: "TestUA/1.0",
  resolveSafeUrl: async (url: string) => guard.resolve,
  safeFetch: async () => guard.fetchImpl,
}));

import { readUrl, readUrls } from "./readUrlCore";

const target = { url: new URL("https://example.com/page"), address: "93.184.216.34", family: 4 as const };

beforeEach(() => {
  guard.resolve = target;
  guard.fetchImpl = null;
  nimble.extract = null;
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const longMarkdown = `Title: The Great Page\n\n${"Lorem ipsum dolor sit amet. ".repeat(30)}`;

describe("readUrl — invalid URLs", () => {
  it.each(["", "   ", "not a url", "https://10.0.0.5/", "ftp://example.com/"])(
    "readUrl(%s) reports an invalid or private url",
    async (url) => {
      guard.resolve = null;
      await expect(readUrl(url as string)).resolves.toEqual({
        url: (url as string).trim(),
        title: "",
        text: "",
        error: "invalid or private url",
      });
    },
  );
});

describe("readUrl — Nimble extract path", () => {
  it("returns the Nimble markdown with its title", async () => {
    nimble.extract = { title: "The Great Page", text: longMarkdown };
    const out = await readUrl("https://example.com/page");
    expect(out.url).toBe("https://example.com/page");
    expect(out.title).toBe("The Great Page");
    expect(out.text).toContain("Lorem ipsum");
    expect(out.error).toBeUndefined();
  });
  it("slices Nimble text to maxChars", async () => {
    nimble.extract = { title: "The Great Page", text: longMarkdown };
    const out = await readUrl("https://example.com/page", 100);
    expect(out.text).toHaveLength(100);
  });
  it("keeps an empty title when Nimble finds none", async () => {
    nimble.extract = { title: "", text: "Some content without a title line. ".repeat(20) };
    const out = await readUrl("https://example.com/page");
    expect(out.title).toBe("");
    expect(out.text.length).toBeGreaterThan(400);
  });
});

describe("readUrl — raw HTML fallback", () => {
  const html = (body: string, title = "Page Title") =>
    `<html><head><title>${title}</title><style>.x{color:red}</style><script>alert(1)</script></head><body>${body}</body></html>`;

  function rawOk(page: string) {
    guard.fetchImpl = {
      response: new Response(page, { status: 200 }),
    };
    vi.stubGlobal("fetch", vi.fn(async () => new Response("short", { status: 200 })));
  }

  it("strips tags, scripts and styles and returns the title", async () => {
    const body = `<h1>Hello world</h1><p>${"This is a long paragraph of readable text. ".repeat(12)}</p>`;
    rawOk(html(body));
    const out = await readUrl("https://example.com/page");
    expect(out.title).toBe("Page Title");
    expect(out.text).toContain("Hello world");
    expect(out.text).not.toContain("alert(1)");
    expect(out.text).not.toContain("color:red");
    expect(out.text).not.toContain("<h1>");
    expect(out.error).toBeUndefined();
  });
  it("decodes common HTML entities", async () => {
    const body = `<p>Fish &amp; Chips &quot;quoted&quot; &#39;single&#39; &lt;tag&gt; &nbsp; done. ${"x ".repeat(150)}</p>`;
    rawOk(html(body));
    const out = await readUrl("https://example.com/page");
    expect(out.text).toContain('Fish & Chips "quoted" \'single\' <tag>');
  });
  it("reports 'too short' when the stripped text is under 200 chars", async () => {
    rawOk(html("<p>tiny</p>"));
    const out = await readUrl("https://example.com/page");
    expect(out.error).toBe("too short");
    expect(out.title).toBe("Page Title");
    expect(out.text).toContain("tiny");
  });
  it("falls back to raw HTML when Nimble returns nothing", async () => {
    const body = `<p>${"Fallback content wins. ".repeat(15)}</p>`;
    rawOk(html(body));
    const out = await readUrl("https://example.com/page");
    expect(out.text).toContain("Fallback content wins");
  });
  it("falls back to raw HTML when the Nimble path throws", async () => {
    const body = `<p>${"After a Nimble failure. ".repeat(15)}</p>`;
    rawOk(html(body));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    const out = await readUrl("https://example.com/page");
    expect(out.text).toContain("After a Nimble failure");
  });
  it("falls back to raw HTML when Nimble is unavailable", async () => {
    const body = `<p>${"After a Nimble outage. ".repeat(15)}</p>`;
    rawOk(html(body));
    const out = await readUrl("https://example.com/page");
    expect(out.text).toContain("After a Nimble outage");
  });
  it("returns the HTTP error when the raw fetch fails", async () => {
    guard.fetchImpl = { response: new Response("nope", { status: 404 }) };
    vi.stubGlobal("fetch", vi.fn(async () => new Response("short", { status: 200 })));
    const out = await readUrl("https://example.com/page");
    expect(out.error).toBe("HTTP 404");
    expect(out.text).toBe("");
  });
  it("returns the thrown message when the raw fetch throws", async () => {
    guard.fetchImpl = (async () => {
      throw new Error("connection reset");
    })();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("short", { status: 200 })));
    const out = await readUrl("https://example.com/page");
    expect(out.error).toBe("connection reset");
  });
  it("slices the raw text to maxChars and the title to 200 chars", async () => {
    const body = `<p>${"word ".repeat(400)}</p>`;
    rawOk(html(body, "T".repeat(300)));
    const out = await readUrl("https://example.com/page", 100);
    expect(out.text).toHaveLength(100);
    expect(out.title).toHaveLength(200);
  });
  it("trims the URL before resolving", async () => {
    nimble.extract = { title: "The Great Page", text: longMarkdown };
    const out = await readUrl("  https://example.com/page  ");
    expect(out.url).toBe("https://example.com/page");
  });
});

describe("readUrls", () => {
  it("reads several URLs and keeps their order", async () => {
    nimble.extract = { title: "The Great Page", text: longMarkdown };
    const out = await readUrls([
      "https://example.com/a",
      "https://example.com/b",
      "https://example.com/c",
    ]);
    expect(out).toHaveLength(3);
    expect(out.map((r) => r.url)).toEqual([
      "https://example.com/a",
      "https://example.com/b",
      "https://example.com/c",
    ]);
  });
  it("skips empty entries", async () => {
    nimble.extract = { title: "The Great Page", text: longMarkdown };
    const out = await readUrls(["", "https://example.com/a", "", "https://example.com/b"]);
    expect(out).toHaveLength(2);
  });
  it("caps at 12 URLs", async () => {
    nimble.extract = { title: "The Great Page", text: longMarkdown };
    const urls = Array.from({ length: 15 }, (_, i) => `https://example.com/${i}`);
    const out = await readUrls(urls);
    expect(out).toHaveLength(12);
  });
  it("returns [] for an empty list", async () => {
    await expect(readUrls([])).resolves.toEqual([]);
  });
  it("keeps per-URL errors in the results", async () => {
    guard.resolve = null;
    const out = await readUrls(["https://10.0.0.5/", "https://example.com/a"]);
    expect(out[0].error).toBe("invalid or private url");
    expect(out[1].error).toBe("invalid or private url");
  });
});
