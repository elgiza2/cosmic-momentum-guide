import { describe, expect, it } from "vitest";
import overviewMd from "@/content/docs/overview.md?raw";
import getStartedMd from "@/content/docs/get-started.md?raw";
import botsMd from "@/content/docs/bots.md?raw";
import chatMd from "@/content/docs/chat-and-collaboration.md?raw";
import computerMd from "@/content/docs/computer-and-apps.md?raw";
import skillsMd from "@/content/docs/skills-routines-and-automations.md?raw";
import mobileMd from "@/content/docs/mobile.md?raw";
import sharedMd from "@/content/docs/shared-bots.md?raw";
import teamsMd from "@/content/docs/teams-and-enterprises.md?raw";

const DOCS: [string, string][] = [
  ["overview", overviewMd],
  ["get-started", getStartedMd],
  ["bots", botsMd],
  ["chat-and-collaboration", chatMd],
  ["computer-and-apps", computerMd],
  ["skills-routines-and-automations", skillsMd],
  ["mobile", mobileMd],
  ["shared-bots", sharedMd],
  ["teams-and-enterprises", teamsMd],
];

/** /docs must name the same plans as the app (Plus/Pro/Ultra) — the old
 *  Premium/Super/Pro+ names confused readers after the plan rename. */
describe("docs plan names", () => {
  it("never mentions Premium, Super or Pro+", () => {
    for (const [slug, source] of DOCS) {
      expect(source, slug).not.toMatch(/\bPremium\b|\bSuper\b|Pro\+/);
    }
  });

  it("mentions the current plan names", () => {
    const all = DOCS.map(([, source]) => source).join("\n");
    for (const plan of ["Plus", "Pro", "Ultra"]) expect(all).toContain(plan);
  });
});
