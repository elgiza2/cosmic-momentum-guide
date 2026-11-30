import { describe, it, expect } from "vitest";
import { disabledTools, skillsOff } from "./botSkills";
describe("bot skills", () => {
  it("everything is on when nothing is switched off", () => { expect(disabledTools({}).size).toBe(0); expect(disabledTools(null).size).toBe(0); });
  it("switching off a skill removes only its tools", () => {
    const off = disabledTools({ skillsOff: ["video"] });
    expect(off.has("render_html_video")).toBe(true);
    expect(off.has("web_search")).toBe(false);
  });
  it("ignores unknown ids", () => { expect(skillsOff({ skillsOff: ["nope", "web"] })).toEqual(["web"]); });
});
