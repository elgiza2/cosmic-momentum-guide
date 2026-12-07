/** Completeness guard for the /countries/* pages (Dec 2026 core-update readiness):
 * every page must be a complete, genuine per-country page — 6 uses, 3 steps,
 * 4 chapters, 5 FAQs, landmarks, photos and a real manifesto — so none of
 * them is a thin stub. Character counts (not word counts) are the floor:
 * CJK scripts carry as much meaning per character as several Latin words,
 * so a word floor would misjudge Chinese/Japanese/Korean pages. */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import type { CountryData } from "./shared";

describe("country pages are complete, genuine pages (no thin stubs)", () => {
  const files = readdirSync("src/components/countries/data").filter((f) => f.endsWith(".json"));

  it("all 195 pages have full structure and real local content", () => {
    expect(files.length).toBe(195);
    for (const f of files) {
      const d = JSON.parse(readFileSync("src/components/countries/data/" + f, "utf8")) as CountryData;
      expect(d.uses?.length).toBeGreaterThanOrEqual(6);
      expect(d.steps?.length).toBeGreaterThanOrEqual(3);
      expect(d.chapters?.length).toBeGreaterThanOrEqual(4);
      expect(d.faq?.length).toBeGreaterThanOrEqual(5);
      expect(d.landmarks?.length).toBeGreaterThanOrEqual(6);
      expect(d.images?.length).toBeGreaterThanOrEqual(1);
      expect(d.manifesto?.length).toBeGreaterThan(50);
      const parts = [
        d.title, d.description, d.h1, d.sub, d.audience, d.manifesto,
        ...d.uses.flatMap((u) => [u.t, u.d]),
        ...d.steps.flatMap((s) => [s.t, s.d]),
        ...d.chapters.flatMap((c) => [c.k, c.t, c.d]),
        ...d.faq.flatMap((q) => [q.q, q.a]),
      ];
      const nonSpace = parts.filter(Boolean).join("").replace(/\s/g, "").length;
      expect(nonSpace).toBeGreaterThanOrEqual(1500);
    }
  });
});
