import { afterEach, describe, expect, it, vi } from "vitest";
import { runAgentLoop } from "./agentLoop.server";
function reply(delta: object) { return new Response(`data: ${JSON.stringify({ choices: [{ delta }] })}\n\ndata: [DONE]\n\n`); }
describe("steerable execution", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it.each(["login", "show_user"])("pauses after %s without text or executing the next tool", async (action) => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const handoff = JSON.stringify({ type: "ceyo.widget", widget: "browser_handoff", handoff: "ceyo.browser_login" });
    const browserRun = vi.fn(async () => handoff);
    const nextRun = vi.fn(async () => "must not execute");
    const fetcher = vi.fn().mockResolvedValue(reply({ tool_calls: [
      { index: 0, id: "login", function: { name: "browser", arguments: JSON.stringify({ action }) } },
      { index: 1, id: "next", function: { name: "next_tool", arguments: "{}" } },
    ] }));
    vi.stubGlobal("fetch", fetcher);
    const events: Record<string, unknown>[] = [];
    const result = await runAgentLoop("Partner", [{ role: "user", content: "Open sign-in" }], (event) => events.push(event), new AbortController().signal, async () => [], {
      maxSteps: 1,
      extras: [
        { name: "browser", def: { type: "function", function: { name: "browser", parameters: { type: "object", properties: {} } } }, run: browserRun },
        { name: "next_tool", def: { type: "function", function: { name: "next_tool", parameters: { type: "object", properties: {} } } }, run: nextRun },
      ],
    });
    expect(result).toBe("");
    expect(browserRun).toHaveBeenCalledWith({ action });
    expect(nextRun).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(events.some((event) => event.type === "agent.tool_result" && (event.part as Record<string, unknown>)?.result === handoff)).toBe(true);
  });
  it("does not mark step exhaustion as completion", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply({ content: "Starting", tool_calls: [{ index: 0, id: "c", function: { name: "test_tool", arguments: "{}" } }] })));
    await expect(runAgentLoop("Partner", [], () => {}, new AbortController().signal, async () => [], { maxSteps: 1, extras: [{ name: "test_tool", def: {}, run: async () => "done" }] })).rejects.toThrow("say \"continue\"");
  });
  it("rejects an empty final response even after successful tools", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const fetcher = vi.fn().mockImplementation(async () => reply({}));
    vi.stubGlobal("fetch", fetcher);
    await expect(runAgentLoop("Partner", [], () => {}, new AbortController().signal)).rejects.toThrow("did not complete");
    // The empty final step is retried exactly once, and the retry offers no tools.
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetcher.mock.calls[1][1].body).tools).toBeUndefined();
  });
  it("recovers when the retry of an empty final step answers", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const fetcher = vi.fn().mockResolvedValueOnce(reply({})).mockResolvedValueOnce(reply({ content: "Here is the answer." }));
    vi.stubGlobal("fetch", fetcher);
    await expect(runAgentLoop("Partner", [{ role: "user", content: "hi" }], () => {}, new AbortController().signal)).resolves.toBe("Here is the answer.");
  });
  it("does not execute a stale command when the user asks to stop", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const run = vi.fn(async () => "created");
    const fetcher = vi.fn().mockResolvedValueOnce(reply({ tool_calls: [{ index: 0, id: "call-1", function: { name: "create_bot", arguments: "{}" } }] })).mockResolvedValueOnce(reply({ content: "Stopped." }));
    vi.stubGlobal("fetch", fetcher);
    const poll = vi.fn().mockResolvedValueOnce(["Stop, don't create anything"]).mockResolvedValue([]);
    const result = await runAgentLoop("Partner", [{ role: "user", content: "Create a bot" }], () => {}, new AbortController().signal, poll, { extras: [{ name: "create_bot", def: { type: "function", function: { name: "create_bot", parameters: { type: "object", properties: {} } } }, run }] });
    expect(run).not.toHaveBeenCalled();
    expect(result).toBe("Stopped.");
    const request = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(request.messages.filter((m: any) => m.content === "Stop, don't create anything")).toHaveLength(1);
  });
  it("refreshes Arabic reply context when the user changes language mid-run", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const fetcher = vi.fn().mockResolvedValueOnce(reply({ content: "Hello." })).mockResolvedValueOnce(reply({ content: "أهلاً يا صاحبي" }));
    vi.stubGlobal("fetch", fetcher);
    const poll = vi.fn().mockResolvedValueOnce(["كلمني بالمصري يا صاحبي"]).mockResolvedValue([]);
    await runAgentLoop("Reply in English", [{ role: "user", content: "Hello" }], () => {}, new AbortController().signal, poll);
    const request = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(request.messages[0].content).toContain("MUST be Arabic, not English");
    expect(request.messages[0].content).toContain("كلمني بالمصري يا صاحبي");
  });
});