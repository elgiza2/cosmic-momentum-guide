import { describe, expect, it } from "vitest";
import { SKILL_CATALOG, SKILL_COUNT, SKILL_CUSTOM_COUNT, SKILL_SYSTEM_COUNT, getSkill, searchSkills } from "./index";
import { loadSkill, loadSkillContent } from "./loader";

/** Bundled skill library: 353 playbooks (301 custom + 52 system); 5 Muse-only ones skipped (see SKIPPED.md). */
describe("skill library catalogue", () => {
  it("holds 353 imported playbooks", () => {
    expect(SKILL_COUNT).toBe(353);
    expect(SKILL_CATALOG.length).toBe(353);
    expect(SKILL_CUSTOM_COUNT).toBe(301);
    expect(SKILL_SYSTEM_COUNT).toBe(52);
  });
  it("has unique ids and complete metadata on every entry", () => {
    const ids = SKILL_CATALOG.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SKILL_CATALOG) {
      expect(s.id.length).toBeGreaterThan(0);
      expect(s.name.length).toBeGreaterThan(0);
      expect(s.description.length).toBeGreaterThan(20);
      expect(s.keywords.length).toBeGreaterThan(0);
      expect(s.category.length).toBeGreaterThan(0);
      expect(s.file).toBe(`${s.id}.md`);
      expect(["custom", "system"]).toContain(s.source);
    }
  });
  it("does not contain the Muse-only skipped skills", () => {
    for (const id of ["muse-early-access", "muse-feedback", "muse_db", "share-ideas", "subscription-status"]) {
      expect(getSkill(id)).toBeUndefined();
    }
  });
  it("finds the right playbook for a task", () => {
    expect(searchSkills("book a flight").map((s) => s.id)).toContain("flight-booking");
    expect(searchSkills("android app").some((s) => s.id.startsWith("android"))).toBe(true);
    expect(searchSkills("edit a short video").map((s) => s.id)).toContain("herk-short-form-edit");
    expect(searchSkills("zxqv blorp wumpus").length).toBe(0);
  });
  it("looks a skill up by id", () => {
    expect(getSkill("flight-booking")?.name).toBeTruthy();
    expect(getSkill("no-such-skill")).toBeUndefined();
  });
});

describe("skill library loader", () => {
  it("loads a playbook's full text by id", async () => {
    const text = await loadSkillContent("flight-booking");
    expect(text).toBeTruthy();
    expect(text!.toLowerCase()).toContain("flight");
  });
  it("loads a herk-edit-kit playbook under its namespaced id", async () => {
    const loaded = await loadSkill("herk-short-form-edit");
    expect(loaded?.entry.source).toBe("custom");
    expect(loaded?.content.length).toBeGreaterThan(1000);
  });
  it("loads the longest playbook in full", async () => {
    const text = await loadSkillContent("claude-api");
    expect(text!.length).toBeGreaterThan(50000);
  });
  it("returns null for an unknown id", async () => {
    expect(await loadSkillContent("no-such-skill")).toBeNull();
    expect(await loadSkill("no-such-skill")).toBeNull();
  });
});
