import { describe, expect, it } from "vitest";
import { canChangeMessage, firstUnreadMessage, mergeMessages } from "./messageState";
import { botsToAnswer, MAX_GROUP_REPLIES, mentionedBots, personLabel } from "./mentions";
import { describeAttachments, parseAttachments, withAttachments, type PeopleAttachment } from "./peopleMediaText";
import type { PeopleMessage } from "./peopleApi";

/**
 * Tests for the people-chat logic the live tests exercised by hand: message
 * editing/deletion rules, unread markers, merging realtime + catch-up
 * messages without resurrecting deleted content, @mention routing to group
 * bots, and the file-attachment message format.
 */

const msg = (over: Partial<PeopleMessage> = {}): PeopleMessage => ({
  id: "m1", thread_id: "t1", sender_id: "u1", bot_id: null, content: "hello",
  created_at: "2026-12-11T00:00:00.000Z", ...over,
});

describe("canChangeMessage", () => {
  it("lets the sender edit their own message", () => {
    expect(canChangeMessage(msg({ sender_id: "u1" }), "u1")).toBe(true);
  });
  it("blocks editing someone else's message", () => {
    expect(canChangeMessage(msg({ sender_id: "u2" }), "u1")).toBe(false);
  });
  it("blocks editing a deleted message even by its sender", () => {
    expect(canChangeMessage(msg({ sender_id: "u1", deleted_at: "2026-12-11T01:00:00.000Z" }), "u1")).toBe(false);
  });
  it("blocks bot messages (no sender) from being edited by a user", () => {
    expect(canChangeMessage(msg({ sender_id: null, bot_id: "b1" }), "u1")).toBe(false);
  });
  it("blocks editing when there is no signed-in user", () => {
    expect(canChangeMessage(msg({ sender_id: "u1" }), "")).toBe(false);
  });
});

describe("firstUnreadMessage", () => {
  const marker = { last_read_at: "2026-12-10T00:00:00.000Z", joined_at: "2026-12-09T00:00:00.000Z" };
  it("finds the first message after the read marker from another user", () => {
    const messages = [
      msg({ id: "m1", sender_id: "u1", created_at: "2026-12-09T12:00:00.000Z" }),
      msg({ id: "m2", sender_id: "u2", created_at: "2026-12-10T12:00:00.000Z" }),
      msg({ id: "m3", sender_id: "u2", created_at: "2026-12-10T13:00:00.000Z" }),
    ];
    expect(firstUnreadMessage(messages, "u1", marker)).toBe("m2");
  });
  it("ignores the reader's own messages", () => {
    const messages = [msg({ id: "m1", sender_id: "u1", created_at: "2026-12-10T12:00:00.000Z" })];
    expect(firstUnreadMessage(messages, "u1", marker)).toBeNull();
  });
  it("ignores deleted messages", () => {
    const messages = [msg({ id: "m1", sender_id: "u2", created_at: "2026-12-10T12:00:00.000Z", deleted_at: "2026-12-10T13:00:00.000Z" })];
    expect(firstUnreadMessage(messages, "u1", marker)).toBeNull();
  });
  it("ignores messages sent before the user joined", () => {
    const messages = [msg({ id: "m1", sender_id: "u2", created_at: "2026-12-08T12:00:00.000Z" })];
    expect(firstUnreadMessage(messages, "u1", marker)).toBeNull();
  });
  it("returns null when everything is read", () => {
    const messages = [msg({ id: "m1", sender_id: "u2", created_at: "2026-12-09T12:00:00.000Z" })];
    expect(firstUnreadMessage(messages, "u1", marker)).toBeNull();
  });
  it("returns null for an empty list", () => {
    expect(firstUnreadMessage([], "u1", marker)).toBeNull();
  });
  it("treats a message exactly at the read marker as read", () => {
    const messages = [msg({ id: "m1", sender_id: "u2", created_at: "2026-12-10T00:00:00.000Z" })];
    expect(firstUnreadMessage(messages, "u1", marker)).toBeNull();
  });
});

describe("mergeMessages", () => {
  it("adds new messages and sorts by created_at", () => {
    const current = [msg({ id: "m2", created_at: "2026-12-11T01:00:00.000Z" })];
    const incoming = [msg({ id: "m1", created_at: "2026-12-11T00:00:00.000Z" })];
    const merged = mergeMessages(current, incoming);
    expect(merged.map((m) => m.id)).toEqual(["m1", "m2"]);
  });
  it("replaces a message with its edited version", () => {
    const current = [msg({ id: "m1", content: "old", edited_at: null })];
    const incoming = [msg({ id: "m1", content: "new", edited_at: "2026-12-11T02:00:00.000Z" })];
    expect(mergeMessages(current, incoming)[0].content).toBe("new");
  });
  it("does not resurrect a deleted message with a stale insert", () => {
    const current = [msg({ id: "m1", content: "gone", deleted_at: "2026-12-11T02:00:00.000Z" })];
    const incoming = [msg({ id: "m1", content: "old text", created_at: "2026-12-11T00:00:00.000Z" })];
    const merged = mergeMessages(current, incoming);
    expect(merged[0].deleted_at).toBe("2026-12-11T02:00:00.000Z");
    expect(merged[0].content).toBe("gone");
  });
  it("does not overwrite a newer edit with an older one", () => {
    const current = [msg({ id: "m1", content: "newer", edited_at: "2026-12-11T03:00:00.000Z" })];
    const incoming = [msg({ id: "m1", content: "older", edited_at: "2026-12-11T02:00:00.000Z" })];
    expect(mergeMessages(current, incoming)[0].content).toBe("newer");
  });
  it("deduplicates by id", () => {
    const current = [msg({ id: "m1" })];
    const incoming = [msg({ id: "m1" })];
    expect(mergeMessages(current, incoming)).toHaveLength(1);
  });
  it("handles empty inputs", () => {
    expect(mergeMessages([], [])).toEqual([]);
    expect(mergeMessages([msg()], [])).toHaveLength(1);
    expect(mergeMessages([], [msg()])).toHaveLength(1);
  });
});

describe("mentionedBots", () => {
  const bots = [{ name: "Helper" }, { name: "Writer" }, { name: "مساعد" }];
  it("finds a bot named with @", () => {
    expect(mentionedBots("Hey @Helper please help", bots)).toEqual([{ name: "Helper" }]);
  });
  it("matches case-insensitively", () => {
    expect(mentionedBots("hey @helper", bots)).toEqual([{ name: "Helper" }]);
    expect(mentionedBots("hey @HELPER", bots)).toEqual([{ name: "Helper" }]);
  });
  it("finds an Arabic-named bot", () => {
    expect(mentionedBots("يا @مساعد ساعدني", bots)).toEqual([{ name: "مساعد" }]);
  });
  it("finds several mentioned bots", () => {
    expect(mentionedBots("@Helper and @Writer", bots)).toEqual([{ name: "Helper" }, { name: "Writer" }]);
  });
  it("returns nothing when no bot is mentioned", () => {
    expect(mentionedBots("hello everyone", bots)).toEqual([]);
  });
  it("does not match a bot name without the @", () => {
    expect(mentionedBots("Helper please", bots)).toEqual([]);
  });
  it("returns nothing for an empty bot list", () => {
    expect(mentionedBots("@Helper", [])).toEqual([]);
  });
});

describe("botsToAnswer", () => {
  it("returns all bots when nobody is mentioned", () => {
    const bots = [{ name: "A" }, { name: "B" }];
    expect(botsToAnswer("hello", bots)).toEqual(bots);
  });
  it("narrows to the mentioned bot when one is named", () => {
    const bots = [{ name: "A" }, { name: "B" }];
    expect(botsToAnswer("hey @B", bots)).toEqual([{ name: "B" }]);
  });
  it("caps replies at MAX_GROUP_REPLIES", () => {
    const bots = Array.from({ length: 12 }, (_, i) => ({ name: `Bot${i}` }));
    expect(botsToAnswer("hello", bots)).toHaveLength(MAX_GROUP_REPLIES);
    expect(MAX_GROUP_REPLIES).toBe(8);
  });
  it("caps even when a mention matches many bots", () => {
    const bots = Array.from({ length: 12 }, (_, i) => ({ name: `Bot` }));
    // All bots share the name "Bot", so the mention matches all of them.
    expect(botsToAnswer("@Bot", bots)).toHaveLength(MAX_GROUP_REPLIES);
  });
  it("returns an empty list when there are no bots", () => {
    expect(botsToAnswer("hello", [])).toEqual([]);
  });
});

describe("personLabel (mentions)", () => {
  const members = [
    { id: "u1", username: "maya", displayName: "Maya" },
    { id: "u2", username: "hamza", displayName: null },
    { id: "u3", username: null, displayName: "Shahd" },
    { id: "u4", username: null, displayName: null },
  ];
  it("shows display name with the @handle", () => {
    expect(personLabel(members, "u1")).toBe("Maya (@maya)");
  });
  it("shows only the @handle when there is no display name", () => {
    expect(personLabel(members, "u2")).toBe("@hamza");
  });
  it("shows only the display name when there is no username", () => {
    expect(personLabel(members, "u3")).toBe("Shahd");
  });
  it("shows 'Member' when the person has no name at all", () => {
    expect(personLabel(members, "u4")).toBe("Member");
  });
  it("shows 'Member' for an unknown id", () => {
    expect(personLabel(members, "nobody")).toBe("Member");
    expect(personLabel(members, null)).toBe("Member");
  });
  it("tells two people with the same display name apart by handle", () => {
    const dupes = [
      { id: "a", username: "maya1", displayName: "Maya" },
      { id: "b", username: "maya2", displayName: "Maya" },
    ];
    expect(personLabel(dupes, "a")).toBe("Maya (@maya1)");
    expect(personLabel(dupes, "b")).toBe("Maya (@maya2)");
    expect(personLabel(dupes, "a")).not.toBe(personLabel(dupes, "b"));
  });
});

describe("withAttachments / parseAttachments / describeAttachments", () => {
  const photo: PeopleAttachment = { path: "t1/photo.jpg", name: "photo.jpg", type: "image/jpeg" };
  const doc: PeopleAttachment = { path: "t1/report.pdf", name: "report.pdf", type: "application/pdf" };
  it("builds a message with a file marker and a caption", () => {
    expect(withAttachments([photo], "look at this")).toBe("[[file:t1/photo.jpg|photo.jpg|image/jpeg]]\nlook at this");
  });
  it("builds a message with several files", () => {
    const text = withAttachments([photo, doc], "files");
    expect(text).toContain("[[file:t1/photo.jpg|photo.jpg|image/jpeg]]");
    expect(text).toContain("[[file:t1/report.pdf|report.pdf|application/pdf]]");
    expect(text).toContain("files");
  });
  it("returns only the caption when there are no files", () => {
    expect(withAttachments([], "just text")).toBe("just text");
  });
  it("returns only markers when there is no caption", () => {
    expect(withAttachments([photo], "")).toBe("[[file:t1/photo.jpg|photo.jpg|image/jpeg]]");
  });
  it("strips marker-breaking characters from names and types (paths are internal and kept as-is)", () => {
    const tricky: PeopleAttachment = { path: "t1/photo.jpg", name: "a|b\nc", type: "image/jpeg" };
    const out = withAttachments([tricky], "");
    expect(out).toContain("a b c");
    expect(out).not.toContain("a|b");
    expect(out).toBe("[[file:t1/photo.jpg|a b c|image/jpeg]]");
  });
  it("parses markers back into files and text", () => {
    const text = withAttachments([photo, doc], "see attached");
    const { files, text: rest } = parseAttachments(text);
    expect(files).toEqual([photo, doc]);
    expect(rest).toBe("see attached");
  });
  it("parses a plain message with no attachments", () => {
    expect(parseAttachments("hello")).toEqual({ files: [], text: "hello" });
  });
  it("describes photos, videos and files in plain text", () => {
    const video: PeopleAttachment = { path: "t1/v.mp4", name: "v.mp4", type: "video/mp4" };
    const text = withAttachments([photo, video, doc], "done");
    expect(describeAttachments(text)).toBe("[photo: photo.jpg] [video: v.mp4] [file: report.pdf] done");
  });
  it("describes a message with no attachments as itself", () => {
    expect(describeAttachments("hello world")).toBe("hello world");
  });
  it("round-trips through withAttachments and parseAttachments", () => {
    const files = [photo, doc];
    const { files: back } = parseAttachments(withAttachments(files, "caption"));
    expect(back).toEqual(files);
  });
});
