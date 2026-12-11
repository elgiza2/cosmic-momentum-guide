import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Regression tests for the group-header bug: opening "Test Group 2" showed a
 * generic "User" in the header even though the sidebar listed it correctly.
 * Root cause: the chat header resolved its title from the thread row, which
 * loads async and starts as null; a null thread fell back to personLabel(null)
 * = "User". Fix: the home list already knows each thread's kind and name, so
 * threads() now caches the list and the chat seeds its thread from that cache
 * immediately (threadTitle is the shared title rule, used by list and header).
 */

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));

import { cachedThreadSummary, normalizeUsername, personLabel, peopleApi, threadTitle, USERNAME_RE, type PersonInfo, type ThreadSummary } from "./peopleApi";

const person = (over: Partial<PersonInfo> = {}): PersonInfo => ({ id: "p1", username: "maya", displayName: "Maya", avatarUrl: null, ...over });
const groupThread = (name: string | null = "Test Group 2"): { kind: "direct" | "group"; name: string | null } => ({ kind: "group", name });
const dmThread = (): { kind: "direct" | "group"; name: string | null } => ({ kind: "direct", name: null });

describe("personLabel", () => {
  it("returns 'User' for a null person (the old header fallback)", () => {
    expect(personLabel(null)).toBe("User");
    expect(personLabel(undefined)).toBe("User");
  });
  it("prefers the display name", () => {
    expect(personLabel(person({ displayName: "Maya", username: "maya" }))).toBe("Maya");
  });
  it("falls back to @username when there is no display name", () => {
    expect(personLabel(person({ displayName: null, username: "maya" }))).toBe("@maya");
  });
  it("returns 'User' when there is neither a display name nor a username", () => {
    expect(personLabel(person({ displayName: null, username: null }))).toBe("User");
  });
  it("returns 'User' when the display name is an empty string", () => {
    expect(personLabel(person({ displayName: "", username: null }))).toBe("User");
  });
  it("prefers a non-empty display name over the username", () => {
    expect(personLabel(person({ displayName: "Maya A.", username: "maya" }))).toBe("Maya A.");
  });
  it("keeps a display name with spaces and Arabic letters", () => {
    expect(personLabel(person({ displayName: "حمزة حسن", username: "hamza" }))).toBe("حمزة حسن");
  });
});

describe("threadTitle", () => {
  it("shows the group name for a group (the Test Group 2 case)", () => {
    expect(threadTitle(groupThread("Test Group 2"), null)).toBe("Test Group 2");
  });
  it("shows the group name even when the other-person lookup is null", () => {
    expect(threadTitle(groupThread("Test Group 3"), null)).toBe("Test Group 3");
    expect(threadTitle(groupThread("Test Group 3"), undefined)).toBe("Test Group 3");
  });
  it("falls back to 'Group' for a group with no name", () => {
    expect(threadTitle(groupThread(null), null)).toBe("Group");
    expect(threadTitle(groupThread(""), null)).toBe("Group");
  });
  it("falls back to the Arabic 'جروب' for a nameless group when ar is true", () => {
    expect(threadTitle(groupThread(null), null, true)).toBe("جروب");
    expect(threadTitle(groupThread(""), null, true)).toBe("جروب");
  });
  it("shows the group's name, not the Arabic fallback, when the group has a name", () => {
    expect(threadTitle(groupThread("My Group"), null, true)).toBe("My Group");
  });
  it("shows the person's label for a direct chat", () => {
    expect(threadTitle(dmThread(), person())).toBe("Maya");
    expect(threadTitle(dmThread(), person({ displayName: null, username: "maya" }))).toBe("@maya");
  });
  it("shows 'User' for a direct chat whose person is unknown", () => {
    expect(threadTitle(dmThread(), null)).toBe("User");
  });
  it("falls back to the person's label when the thread has not loaded yet", () => {
    expect(threadTitle(null, person())).toBe("Maya");
    expect(threadTitle(undefined, person())).toBe("Maya");
  });
  it("falls back to 'User' only when neither the thread nor the person is known", () => {
    expect(threadTitle(null, null)).toBe("User");
    expect(threadTitle(undefined, undefined)).toBe("User");
  });
  it("never shows a group name for a direct chat", () => {
    // A DM thread carries name: null, so the title must come from the person.
    expect(threadTitle(dmThread(), person({ displayName: "Shahd" }))).toBe("Shahd");
  });
  it("is consistent between the list and the header for the same thread", () => {
    // Both the sidebar and the chat header call threadTitle with the same
    // thread summary, so they must agree — the old bug was that they did not.
    const summary: ThreadSummary = {
      id: "t2", kind: "group", name: "Test Group 2", updatedAt: "2026-12-11T00:00:00Z",
      lastReadAt: "2026-12-11T00:00:00Z", unreadCount: 0, members: [], last: null,
    };
    expect(threadTitle(summary, null)).toBe("Test Group 2");
    expect(threadTitle({ kind: summary.kind, name: summary.name }, null)).toBe("Test Group 2");
  });
});

describe("cachedThreadSummary / threads() cache", () => {
  beforeEach(() => { rpc.mockReset(); });

  const listResponse = (threads: Partial<ThreadSummary>[]): ThreadSummary[] => threads.map((t, i) => ({
    id: t.id ?? `t${i}`, kind: t.kind ?? "group", name: t.name ?? null,
    updatedAt: "2026-12-11T00:00:00Z", lastReadAt: "2026-12-11T00:00:00Z",
    unreadCount: 0, members: [], last: null, ...t,
  }));

  it("returns null for an unknown thread before any list load", () => {
    expect(cachedThreadSummary("no-such-thread")).toBeNull();
  });

  it("caches every thread from the list so a chat can seed its header", async () => {
    const rows = listResponse([
      { id: "t2", kind: "group", name: "Test Group 2" },
      { id: "t3", kind: "group", name: "Test Group 3" },
      { id: "d1", kind: "direct", name: null, members: [person({ id: "p1" })] },
    ]);
    rpc.mockResolvedValueOnce({ data: rows, error: null });
    rpc.mockResolvedValueOnce({ data: [], error: null });
    const summaries = await peopleApi.threads();
    expect(summaries).toHaveLength(3);
    expect(cachedThreadSummary("t2")?.name).toBe("Test Group 2");
    expect(cachedThreadSummary("t2")?.kind).toBe("group");
    expect(cachedThreadSummary("t3")?.name).toBe("Test Group 3");
    expect(cachedThreadSummary("d1")?.kind).toBe("direct");
  });

  it("keeps the cached kind so the header knows a group is a group", async () => {
    const rows = listResponse([{ id: "t2", kind: "group", name: "Test Group 2" }]);
    rpc.mockResolvedValueOnce({ data: rows, error: null });
    rpc.mockResolvedValueOnce({ data: [], error: null });
    await peopleApi.threads();
    const cached = cachedThreadSummary("t2");
    expect(cached).not.toBeNull();
    // With kind + name cached, threadTitle resolves the header correctly.
    expect(threadTitle(cached, null)).toBe("Test Group 2");
  });

  it("replaces stale cache entries on the next list load", async () => {
    rpc.mockResolvedValueOnce({ data: listResponse([{ id: "t2", kind: "group", name: "Old Name" }]), error: null });
    rpc.mockResolvedValueOnce({ data: [], error: null });
    await peopleApi.threads();
    expect(cachedThreadSummary("t2")?.name).toBe("Old Name");
    rpc.mockResolvedValueOnce({ data: listResponse([{ id: "t2", kind: "group", name: "New Name" }]), error: null });
    rpc.mockResolvedValueOnce({ data: [], error: null });
    await peopleApi.threads();
    expect(cachedThreadSummary("t2")?.name).toBe("New Name");
  });

  it("drops threads that are gone from the list", async () => {
    rpc.mockResolvedValueOnce({ data: listResponse([{ id: "t2", kind: "group", name: "Test Group 2" }]), error: null });
    rpc.mockResolvedValueOnce({ data: [], error: null });
    await peopleApi.threads();
    expect(cachedThreadSummary("t2")).not.toBeNull();
    rpc.mockResolvedValueOnce({ data: listResponse([]), error: null });
    rpc.mockResolvedValueOnce({ data: [], error: null });
    await peopleApi.threads();
    expect(cachedThreadSummary("t2")).toBeNull();
  });

  it("attaches unread counts to the returned summaries", async () => {
    rpc.mockResolvedValueOnce({ data: listResponse([{ id: "t2" }, { id: "t3" }]), error: null });
    rpc.mockResolvedValueOnce({ data: [{ thread_id: "t2", unread_count: 4 }], error: null });
    const summaries = await peopleApi.threads();
    expect(summaries.find((s) => s.id === "t2")?.unreadCount).toBe(4);
    expect(summaries.find((s) => s.id === "t3")?.unreadCount).toBe(0);
  });
});

describe("normalizeUsername", () => {
  it("lowercases and trims", () => {
    expect(normalizeUsername("  Maya_1 ")).toBe("maya_1");
    expect(normalizeUsername("HAMZA")).toBe("hamza");
  });
  it("keeps allowed characters", () => {
    expect(normalizeUsername("maya_99")).toBe("maya_99");
  });
  it("strips a leading @", () => {
    expect(normalizeUsername("@maya")).toBe("maya");
  });
  it("handles an empty string", () => {
    expect(normalizeUsername("")).toBe("");
  });
});

describe("USERNAME_RE", () => {
  it("accepts 3-20 lowercase letters, numbers and underscores", () => {
    expect(USERNAME_RE.test("maya")).toBe(true);
    expect(USERNAME_RE.test("maya_99")).toBe(true);
    expect(USERNAME_RE.test("abc")).toBe(true);
    expect(USERNAME_RE.test("a".repeat(20))).toBe(true);
  });
  it("rejects names that are too short or too long", () => {
    expect(USERNAME_RE.test("ab")).toBe(false);
    expect(USERNAME_RE.test("a".repeat(21))).toBe(false);
    expect(USERNAME_RE.test("")).toBe(false);
  });
  it("rejects uppercase, spaces and special characters", () => {
    expect(USERNAME_RE.test("Maya")).toBe(false);
    expect(USERNAME_RE.test("maya smith")).toBe(false);
    expect(USERNAME_RE.test("maya!")).toBe(false);
    expect(USERNAME_RE.test("maya.smith")).toBe(false);
    expect(USERNAME_RE.test("maya-smith")).toBe(false);
  });
});
