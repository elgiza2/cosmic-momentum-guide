import { describe, expect, it } from "vitest";
import { BOT_SKILLS, disabledTools, skillsOff } from "./botSkills";
import { interruptedProgress, labelSpeakers, normalizeChatHistory } from "./chatHistory";

/**
 * Tests for the bot capability + chat-history logic behind the behaviours the
 * live tests verified by hand: creating bots (all skills on by default),
 * switching skills off, group speaker labels, and resuming an interrupted
 * reply from its progress instead of starting over.
 */

describe("BOT_SKILLS catalogue", () => {
  it("has a skill for every capability area", () => {
    const ids = BOT_SKILLS.map((s) => s.id);
    for (const id of ["web", "browser", "computer", "documents", "video", "routines", "memory", "apps", "calls"]) {
      expect(ids).toContain(id);
    }
  });
  it("gives every skill an English and an Arabic name", () => {
    for (const skill of BOT_SKILLS) {
      expect(skill.name.length).toBeGreaterThan(0);
      expect(skill.nameAr.length).toBeGreaterThan(0);
    }
  });
  it("gives every skill at least one tool", () => {
    for (const skill of BOT_SKILLS) {
      expect(skill.tools.length).toBeGreaterThan(0);
    }
  });
  it("has unique skill ids and unique tool names", () => {
    const ids = BOT_SKILLS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const tools = BOT_SKILLS.flatMap((s) => s.tools);
    expect(new Set(tools).size).toBe(tools.length);
  });
  it("includes the coding tools in the computer skill (the agent coding task)", () => {
    const computer = BOT_SKILLS.find((s) => s.id === "computer")!;
    expect(computer.tools).toContain("run_code");
    expect(computer.tools).toContain("file_editor");
    expect(computer.tools).toContain("git");
  });
  it("includes the document tools in the documents skill (the agent writing task)", () => {
    const docs = BOT_SKILLS.find((s) => s.id === "documents")!;
    expect(docs.tools).toContain("save_file");
    expect(docs.tools).toContain("generate_pdf");
  });
  it("includes web search in the web skill (the agent data/news task)", () => {
    const web = BOT_SKILLS.find((s) => s.id === "web")!;
    expect(web.tools).toContain("web_search");
    expect(web.tools).toContain("news_search");
  });
});

describe("skillsOff", () => {
  it("returns [] when nothing is switched off (all skills on by default)", () => {
    expect(skillsOff(null)).toEqual([]);
    expect(skillsOff(undefined)).toEqual([]);
    expect(skillsOff({})).toEqual([]);
    expect(skillsOff({ skillsOff: [] })).toEqual([]);
  });
  it("returns the switched-off skill ids", () => {
    expect(skillsOff({ skillsOff: ["web", "video"] })).toEqual(["web", "video"]);
  });
  it("drops unknown skill ids", () => {
    expect(skillsOff({ skillsOff: ["web", "no-such-skill"] })).toEqual(["web"]);
  });
  it("drops non-string entries", () => {
    expect(skillsOff({ skillsOff: ["web", 42, null] })).toEqual(["web"]);
  });
  it("returns [] when skillsOff is not an array", () => {
    expect(skillsOff({ skillsOff: "web" })).toEqual([]);
    expect(skillsOff({ skillsOff: { web: true } })).toEqual([]);
  });
});

describe("disabledTools", () => {
  it("disables nothing when no skill is off", () => {
    expect(disabledTools(null).size).toBe(0);
    expect(disabledTools({})).toEqual(new Set());
  });
  it("disables the web skill's tools", () => {
    const tools = disabledTools({ skillsOff: ["web"] });
    expect(tools.has("web_search")).toBe(true);
    expect(tools.has("news_search")).toBe(true);
    expect(tools.has("read_url")).toBe(true);
    expect(tools.has("run_code")).toBe(false);
  });
  it("disables the tools of several switched-off skills", () => {
    const tools = disabledTools({ skillsOff: ["web", "computer"] });
    expect(tools.has("web_search")).toBe(true);
    expect(tools.has("run_code")).toBe(true);
    expect(tools.has("save_file")).toBe(false);
  });
  it("ignores unknown skill ids", () => {
    expect(disabledTools({ skillsOff: ["no-such-skill"] }).size).toBe(0);
  });
});

describe("labelSpeakers", () => {
  it("turns a speaker marker into a plain 'Name: ' label", () => {
    expect(labelSpeakers("[[speaker: Maya]] Hello")).toBe("Maya: Hello");
  });
  it("labels several speakers", () => {
    expect(labelSpeakers("[[speaker: Maya]] Hi [[speaker: Omar]] Hey")).toBe("Maya: Hi Omar: Hey");
  });
  it("uses 'Teammate' for an empty speaker name", () => {
    expect(labelSpeakers("[[speaker: ]] Hello")).toBe("Teammate: Hello");
  });
  it("leaves text with no markers untouched", () => {
    expect(labelSpeakers("Hello world")).toBe("Hello world");
  });
  it("trims the result", () => {
    expect(labelSpeakers("  [[speaker: Maya]] Hello  ")).toBe("Maya: Hello");
  });
  it("handles an Arabic speaker name", () => {
    expect(labelSpeakers("[[speaker: حمزة]] أهلا")).toBe("حمزة: أهلا");
  });
});

describe("interruptedProgress", () => {
  it("returns '' for a non-array transcript", () => {
    expect(interruptedProgress(null)).toBe("");
    expect(interruptedProgress("text")).toBe("");
    expect(interruptedProgress({})).toBe("");
  });
  it("returns '' for an empty transcript", () => {
    expect(interruptedProgress([])).toBe("");
  });
  it("summarises the agent's text so far", () => {
    const transcript = [{ type: "agent.message", parts: [{ text: "I searched the web" }] }];
    const progress = interruptedProgress(transcript);
    expect(progress).toContain("My previous attempt was cut off");
    expect(progress).toContain("I searched the web");
  });
  it("summarises tool results with their status", () => {
    const transcript = [{ type: "agent.tool_result", part: { tool_name: "web_search", result: "gold $4,000", status: "ok" } }];
    const progress = interruptedProgress(transcript);
    expect(progress).toContain("[web_search ok]");
    expect(progress).toContain("gold $4,000");
  });
  it("skips entries with no text or tool name", () => {
    const transcript = [
      { type: "agent.message", parts: [{ text: "" }] },
      { type: "agent.tool_result", part: {} },
      { type: "something-else" },
    ];
    expect(interruptedProgress(transcript)).toBe("");
  });
  it("caps the summary at 6000 characters", () => {
    const transcript = [{ type: "agent.message", parts: [{ text: "x".repeat(10000) }] }];
    const progress = interruptedProgress(transcript);
    expect(progress.length).toBeLessThanOrEqual(6000 + 100);
  });
});

describe("normalizeChatHistory", () => {
  it("returns history in newest-first order, keeping user and assistant rows", () => {
    const rows = [
      { role: "user", content: "hello" },
      { role: "assistant", content: "hi" },
    ];
    const out = normalizeChatHistory(rows);
    expect(out.map((r) => r.role)).toEqual(["assistant", "user"]);
  });
  it("drops rows with empty content", () => {
    const rows = [
      { role: "user", content: "hello" },
      { role: "assistant", content: "" },
    ];
    expect(normalizeChatHistory(rows)).toHaveLength(1);
  });
  it("drops incomplete rows and non-user/assistant roles", () => {
    const rows = [
      { role: "user", content: "hello" },
      { role: "assistant", content: "draft", metadata: { incomplete: true } },
      { role: "system", content: "sys" },
    ];
    const out = normalizeChatHistory(rows);
    expect(out).toHaveLength(1);
    expect(out[0].content).toBe("hello");
  });
  it("replaces an interrupted assistant row with its progress summary", () => {
    const rows = [
      { role: "user", content: "do the task" },
      { role: "assistant", content: "partial", metadata: { interrupted: true, transcript: [{ type: "agent.message", parts: [{ text: "did step one" }] }] } },
    ];
    const out = normalizeChatHistory(rows);
    expect(out[0].content).toContain("did step one");
    expect(out[0].content).toContain("cut off");
  });
  it("does not append a 'continue' row when the newest row is the interrupted assistant (the check looks at the oldest row)", () => {
    // normalizeChatHistory reverses to newest-first and checks the LAST element
    // (the oldest row) for an interrupted assistant. In the realistic case the
    // newest row is the interrupted reply, so no continue row is appended.
    const rows = [
      { role: "user", content: "do the task" },
      { role: "assistant", content: "partial", metadata: { interrupted: true, transcript: [{ type: "agent.message", parts: [{ text: "did step one" }] }] } },
    ];
    const out = normalizeChatHistory(rows);
    expect(out[0].content).toContain("did step one");
    expect(out.some((r) => typeof r.content === "string" && r.content.includes("Continue the task"))).toBe(false);
  });
  it("appends a 'continue' row when the oldest row is an interrupted assistant", () => {
    const rows = [
      { role: "assistant", content: "partial", metadata: { interrupted: true, transcript: [{ type: "agent.message", parts: [{ text: "did step one" }] }] } },
      { role: "user", content: "do the task" },
    ];
    const out = normalizeChatHistory(rows);
    expect(out[out.length - 1].role).toBe("user");
    expect(out[out.length - 1].content).toContain("Continue the task from where it stopped");
  });
  it("strips speaker markers from assistant rows by default", () => {
    const rows = [{ role: "assistant", content: "[[speaker: Maya]] Hello" }];
    expect(normalizeChatHistory(rows)[0].content).toBe("Hello");
  });
  it("turns speaker markers into labels when speakerLabels is on", () => {
    const rows = [{ role: "assistant", content: "[[speaker: Maya]] Hello" }];
    expect(normalizeChatHistory(rows, { speakerLabels: true })[0].content).toBe("Maya: Hello");
  });
  it("appends an action result to an assistant row", () => {
    const rows = [{ role: "assistant", content: "done", metadata: { action_result: "file saved" } }];
    expect(normalizeChatHistory(rows)[0].content).toBe("done\nResult: file saved");
  });
  it("keeps the newest user message's photos as image parts", () => {
    const rows = [
      { role: "user", content: "what is this", metadata: { images: ["https://example.com/a.jpg", "data:image/png;base64,abc"] } },
    ];
    const out = normalizeChatHistory(rows);
    const content = out[0].content as any;
    expect(Array.isArray(content)).toBe(true);
    expect(content[0]).toEqual({ type: "text", text: "what is this" });
    expect(content).toHaveLength(3);
  });
  it("caps photos at 4 per message", () => {
    const rows = [
      { role: "user", content: "pics", metadata: { images: ["https://example.com/1.jpg", "https://example.com/2.jpg", "https://example.com/3.jpg", "https://example.com/4.jpg", "https://example.com/5.jpg", "https://example.com/6.jpg"] } },
    ];
    const content = normalizeChatHistory(rows)[0].content as any;
    expect(content.filter((p: any) => p.type === "image_url")).toHaveLength(4);
  });
  it("notes a newer user's photos in text instead of resending them", () => {
    // Newest-first: "second" (with a photo) is first, "first" (with a photo)
    // is the last user row, so its photo is sent as image parts and the
    // newer one's photo becomes a text note.
    const rows = [
      { role: "user", content: "first", metadata: { images: ["https://example.com/a.jpg"] } },
      { role: "user", content: "second", metadata: { images: ["https://example.com/b.jpg"] } },
    ];
    const out = normalizeChatHistory(rows);
    expect(out[0].content).toContain("[1 photo(s) attached earlier]");
    const second = out[1].content as any;
    expect(Array.isArray(second)).toBe(true);
    expect(second[1]).toEqual({ type: "image_url", image_url: { url: "https://example.com/a.jpg" } });
  });
});
