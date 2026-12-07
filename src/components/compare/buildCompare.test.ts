/** Depth guard for the /compare pages (Dec 2026 core-update readiness):
 * the update rewards pages that answer longer, more complex questions, so
 * every comparison must carry a real "what changes" section and 8 FAQs. */
import { describe, it, expect } from "vitest";
import { comparePage, compareIndex } from "./buildCompare";
import { TOOLS } from "./tools";

const strip = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

describe("compare pages", () => {
  it("every tool page answers complex questions in depth", () => {
    for (const t of TOOLS) {
      const html = comparePage(t, "https://ceyo.si");
      const words = strip(html).split(" ").filter(Boolean).length;
      expect(words).toBeGreaterThanOrEqual(700);
      expect((html.match(/<details>/g) || []).length).toBeGreaterThanOrEqual(8);
      expect(html).toContain("What actually changes if you switch");
      expect(html).toContain("FAQPage");
    }
  });

  it("titles and descriptions are unique", () => {
    const titles = new Set<string>();
    const descs = new Set<string>();
    for (const t of TOOLS) {
      const html = comparePage(t, "https://ceyo.si");
      const title = html.match(/<title>(.*?)<\/title>/)![1];
      const desc = html.match(/<meta name="description" content="(.*?)">/)![1];
      expect(titles.has(title)).toBe(false);
      titles.add(title);
      expect(descs.has(desc)).toBe(false);
      descs.add(desc);
    }
  });

  it("index guides the choice", () => {
    expect(compareIndex("https://ceyo.si")).toContain("How to choose");
  });
});
