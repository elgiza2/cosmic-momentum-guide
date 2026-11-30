import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RawEvent } from "@/lib/agentsky/client";

const mocks = vi.hoisted(() => ({ events: vi.fn(), send: vi.fn(), listener: null as null | ((e: RawEvent) => void), changed: null as null | ((id: string) => void) }));
vi.mock("@/lib/agentsky/client", () => ({
  agentApi: { events: mocks.events, send: mocks.send, requests: async () => ({ requests: [] }) },
  onSessionChanged: (fn: (id: string) => void) => { mocks.changed = fn; return () => {}; },
  openStream: (_id: string, fn: (e: RawEvent) => void, signal: AbortSignal) => {
    mocks.listener = fn;
    return new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()));
  },
}));
import { useAgentSession } from "./useAgentSession";

describe("chat message continuity", () => {
  beforeEach(() => { localStorage.clear(); localStorage.setItem("megsy_last_user_id", "chat-owner"); vi.clearAllMocks(); mocks.events.mockResolvedValue({ events: [], status: "idle" }); });
  it("restores the complete answer and its cards immediately after leaving and returning", async () => {
    const history: RawEvent[] = [
      { id: "question", type: "user.message", content: [{ type: "text", text: "Prepare the report" }] },
      { id: "run", type: "session.status_running", messageId: "saved-answer" },
      { id: "file", type: "agent.tool_result", part: { type: "tool_result", call_id: "save-report", tool_name: "save_file", result: { type: "ceyo.file", id: "report-document", name: "report.txt" } } },
      ...Array.from({ length: 130 }, (_, i): RawEvent => ({ id: `chunk-${i}`, type: "agent.message", parts: [{ type: "text", text: `Section ${i}. `, stream_id: "answer" }] })),
      { id: "idle", type: "session.status_idle" },
    ];
    mocks.events.mockResolvedValue({ events: history, status: "idle" });
    const first = renderHook(() => useAgentSession("long-chat", "en"));
    await waitFor(() => expect(first.result.current.turns).toHaveLength(2));
    const original = first.result.current.turns;
    first.unmount();
    mocks.events.mockImplementation(() => new Promise(() => {}));
    const returned = renderHook(() => useAgentSession("long-chat", "en"));
    expect(returned.result.current.turns).toEqual(original);
    returned.unmount();
  });
  it("ignores a previous chat's late stream callback after switching chats", async () => {
    const hook = renderHook(({ id }) => useAgentSession(id, "en"), { initialProps: { id: "first-chat" } });
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    const previousListener = mocks.listener;
    hook.rerender({ id: "second-chat" });
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    act(() => previousListener?.({ id: "old-answer", type: "agent.message", parts: [{ type: "text", text: "Answer from first chat" }] }));
    expect(hook.result.current.turns).toEqual([]);
  });
  it("rejects an old history request after leaving and reopening the same chat", async () => {
    let finishOld: ((value: { events: RawEvent[]; status: string }) => void) | undefined;
    mocks.events.mockImplementationOnce(() => new Promise((resolve) => { finishOld = resolve; }));
    const hook = renderHook(({ id }) => useAgentSession(id, "en"), { initialProps: { id: "return-chat" } });
    hook.rerender({ id: "other-chat" });
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    const latest: RawEvent = { id: "latest", type: "user.message", content: [{ type: "text", text: "Latest message" }] };
    mocks.events.mockResolvedValue({ events: [latest], status: "idle" });
    hook.rerender({ id: "return-chat" });
    await waitFor(() => expect(hook.result.current.turns[0]).toMatchObject({ id: "latest", text: "Latest message" }));
    await act(async () => { finishOld?.({ events: [], status: "running" }); });
    expect(hook.result.current.turns[0]).toMatchObject({ id: "latest", text: "Latest message" });
    expect(hook.result.current.running).toBe(false);
  });
  it("shows a sent message immediately and keeps it through a stale history reload", async () => {
    let finish: ((event: RawEvent) => void) | undefined;
    mocks.send.mockImplementation(() => new Promise<RawEvent>((resolve) => { finish = resolve; }));
    const { result } = renderHook(() => useAgentSession("chat-1", "en"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.send("Keep this message"));
    expect(result.current.turns.filter((t) => t.type === "user").map((t) => t.text)).toEqual(["Keep this message"]);
    await act(async () => { mocks.changed?.("chat-1"); });
    expect(result.current.turns.filter((t) => t.type === "user").map((t) => t.text)).toEqual(["Keep this message"]);
    const saved: RawEvent = { id: mocks.send.mock.calls[0][3], type: "user.message", content: [{ type: "text", text: "Keep this message" }] };
    await act(async () => { finish?.(saved); });
    mocks.events.mockResolvedValue({ events: [saved], status: "idle" });
    await act(async () => { mocks.changed?.("chat-1"); });
    expect(result.current.turns.filter((t) => t.type === "user").map((t) => t.text)).toEqual(["Keep this message"]);
  });
  it("keeps a user's identity and order when a streamed saved message arrives before send resolves", async () => {
    let finish: ((event: RawEvent) => void) | undefined;
    mocks.send.mockImplementation(() => new Promise<RawEvent>((resolve) => { finish = resolve; }));
    const { result } = renderHook(() => useAgentSession("chat-2", "en"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.send("Do the work"));
    const original = result.current.turns.find((t) => t.type === "user");
    const id = mocks.send.mock.calls[0]?.[3] || "persisted-id";
    const saved: RawEvent = { id, type: "user.message", content: [{ type: "text", text: "Do the work" }] };
    act(() => mocks.listener?.(saved));
    act(() => mocks.listener?.({ id: "run", type: "session.status_running" }));
    act(() => mocks.listener?.({ id: "answer", type: "agent.message", parts: [{ type: "text", text: "On it", stream_id: "run" }] }));
    await act(async () => { finish?.(saved); });
    expect(result.current.turns.filter((t) => t.type === "user")).toHaveLength(1);
    expect(result.current.turns[0]?.id).toBe(original?.id);
  });
});