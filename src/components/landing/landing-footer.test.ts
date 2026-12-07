/** Landing footer readability guard: on mobile the starry background is a
 *  canvas painted from the video — if the video never loads, the canvas stays
 *  blank. The footer must carry its own dark background so the white text
 *  (brand, link columns, copyright, "Listed on", SEO panels) stays readable
 *  even with no poster, no video and no painted sky. */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const html = readFileSync("src/components/landing/ceyo-landing.html", "utf8");

describe("landing footer background", () => {
  it("gives .fscene a dark background of its own", () => {
    const rule = /\.fscene\{[^}]*\}/.exec(html)?.[0] ?? "";
    expect(rule).toContain("background:#070a12");
    expect(rule).toContain("color:#fff");
  });

  it("never clears that background in the mobile query", () => {
    const mobile = html.split("@media (max-width:760px)")[1]?.split("@media")[0] ?? "";
    expect(mobile).not.toMatch(/\.fscene\{[^}]*background\s*:\s*(transparent|none|var\(--paper\))/);
    expect(mobile).not.toContain(".fscene{background");
  });
});
