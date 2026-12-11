import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MODEL_FETCH_TIMEOUT_MS,
  STREAM_CONTENT_STALL_MS,
  STREAM_FIRST_CHUNK_MS,
  STREAM_STALL_MS,
  STREAM_STEP_MAX_MS,
  TOOL_TIMEOUT_DEFAULT_MS,
  promiseTimeout,
  runAgentLoop,
  toolTimeoutMs,
  withToolTimeout,
} from "./agentLoop.server";

/**
 * Regression tests for the Dec 8, 2026 hang: the Ceyo agent sat on a
 * web-search step spinner ("بدوّر على «Ceyo vs /site:ceyo.si»") for a very
 * long time instead of timing out and completing. No step may spin forever:
 * every tool call, model fetch and stream read has a hard cap, and a timeout
 * surfaces as a recoverable error the agent works around.
 */
describe("no step spins forever", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

  it("withToolTimeout rejects a never-settling tool call", async () => {
    const never = new Promise<string>(() => {});
    await expect(withToolTimeout("web_search", () => never, 50)).rejects.toThrow("took longer than");
  });

  it("withToolTimeout passes a fast success through", async () => {
    await expect(withToolTimeout("web_search", async () => "ok", 50)).resolves.toBe("ok");
  });

  it("toolTimeoutMs caps every tool, including unknown ones", () => {
    expect(toolTimeoutMs("web_search")).toBe(30_000);
    expect(toolTimeoutMs("read_url")).toBe(45_000);
    expect(toolTimeoutMs("browser")).toBe(TOOL_TIMEOUT_DEFAULT_MS);
    expect(toolTimeoutMs("delegate_to_bot")).toBe(1_200_000);
    expect(toolTimeoutMs("start_long_task")).toBe(2_400_000);
    expect(toolTimeoutMs("create_video_montage")).toBe(300_000);
    expect(toolTimeoutMs("some_future_tool")).toBe(TOOL_TIMEOUT_DEFAULT_MS);
  });

  it("promiseTimeout resolves fast values and rejects on timeout", async () => {
    await expect(promiseTimeout(Promise.resolve("ok"), 50, "too slow")).resolves.toBe("ok");
    await expect(promiseTimeout(new Promise(() => {}), 50, "too slow")).rejects.toThrow("too slow");
  });

  it("model stream stall windows are short enough to fail over fast", () => {
    expect(STREAM_FIRST_CHUNK_MS).toBeLessThanOrEqual(20_000);
    expect(STREAM_STALL_MS).toBeLessThanOrEqual(30_000);
    expect(MODEL_FETCH_TIMEOUT_MS).toBeLessThanOrEqual(60_000);
  });

  it("stream caps bound a trickling stream: a reply that never ends is dropped, not hung", () => {
    expect(STREAM_CONTENT_STALL_MS).toBeLessThanOrEqual(180_000);
    expect(STREAM_STEP_MAX_MS).toBeLessThanOrEqual(300_000);
  });

  it("a stream that only trickles keep-alives is dropped and the reply still completes", async () => {
    vi.useFakeTimers();
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const enc = new TextEncoder();
    // First model: an SSE stream that never ends and never sends a data line —
    // only keep-alive comments, so the per-read stall timer never fires and
    // the step deadline is never reached inside the read loop.
    const trickle = new Response(new ReadableStream({
      start(c) {
        let alive = true;
        const tick = () => {
          if (!alive) return;
          try { c.enqueue(enc.encode(": ping\n\n")); } catch { alive = false; return; }
          setTimeout(tick, 1000);
        };
        tick();
      },
    }));
    const reply = (delta: object) => new Response(`data: ${JSON.stringify({ choices: [{ delta }] })}\n\ndata: [DONE]\n\n`);
    const fetcher = vi.fn()
      .mockResolvedValueOnce(trickle)
      .mockResolvedValueOnce(reply({ content: "Hello, I am Sam." }));
    vi.stubGlobal("fetch", fetcher);
    const events: Record<string, unknown>[] = [];
    const run = runAgentLoop("Partner", [{ role: "user", content: "hello, who are you?" }], (event) => events.push(event), new AbortController().signal, async () => [], {
      maxSteps: 4,
    });
    // Advance past the 3-minute no-content cap; the trickling stream must be
    // dropped and the step retried on the next model instead of spinning.
    await vi.advanceTimersByTimeAsync(STREAM_CONTENT_STALL_MS + 5000);
    const result = await run;
    expect(result).toContain("Hello, I am Sam.");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("a stream that only trickles tool-call fragments is dropped and the reply still completes", async () => {
    vi.useFakeTimers();
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const enc = new TextEncoder();
    // Tool-call fragments prove the connection is alive but are not an
    // answer: they must not reset the no-content clock, or the reply spins
    // on "Reviewing what I found" forever (Dec 10, 2026 hang — the provider
    // trickled tool calls for 10+ minutes with no error and no Retry).
    const trickle = new Response(new ReadableStream({
      start(c) {
        let alive = true;
        let n = 0;
        const tick = () => {
          if (!alive) return;
          try { c.enqueue(enc.encode(`data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: `{"q":${n}}` } }] } }] })}\n\n`)); } catch { alive = false; return; }
          n++;
          setTimeout(tick, 1000);
        };
        tick();
      },
    }));
    const reply = (delta: object) => new Response(`data: ${JSON.stringify({ choices: [{ delta }] })}\n\ndata: [DONE]\n\n`);
    const fetcher = vi.fn()
      .mockResolvedValueOnce(trickle)
      .mockResolvedValueOnce(reply({ content: "Hello, I am Sam." }));
    vi.stubGlobal("fetch", fetcher);
    const events: Record<string, unknown>[] = [];
    const run = runAgentLoop("Partner", [{ role: "user", content: "hello, who are you?" }], (event) => events.push(event), new AbortController().signal, async () => [], {
      maxSteps: 4,
    });
    // Advance past the 3-minute no-content cap; the tool-call trickle must be
    // dropped and the step retried on the next model instead of spinning.
    await vi.advanceTimersByTimeAsync(STREAM_CONTENT_STALL_MS + 5000);
    const result = await run;
    expect(result).toContain("Hello, I am Sam.");
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("a hanging web_search step times out and the reply still completes", async () => {
    vi.useFakeTimers();
    vi.stubEnv("CEREBRAS_API_KEY", "test-only");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const reply = (delta: object) => new Response(`data: ${JSON.stringify({ choices: [{ delta }] })}\n\ndata: [DONE]\n\n`);
    const fetcher = vi.fn()
      .mockResolvedValueOnce(reply({ tool_calls: [{ index: 0, id: "s1", function: { name: "web_search", arguments: JSON.stringify({ query: "Ceyo vs site:ceyo.si" }) } }] }))
      .mockResolvedValueOnce(reply({ content: "Finished without search results." }));
    vi.stubGlobal("fetch", fetcher);
    const hangForever = new Promise<string>(() => {});
    const events: Record<string, unknown>[] = [];
    const run = runAgentLoop("Partner", [{ role: "user", content: "Audit ceyo.si visibility" }], (event) => events.push(event), new AbortController().signal, async () => [], {
      maxSteps: 4,
      extras: [{ name: "web_search", def: { type: "function", function: { name: "web_search", parameters: { type: "object", properties: {} } } }, run: () => hangForever }],
    });
    // The 30s web_search cap fires; the loop must not sit on the spinner.
    await vi.advanceTimersByTimeAsync(35_000);
    const result = await run;
    expect(result).toContain("Finished without search results.");
    expect(events.some((event) => event.type === "agent.tool_result" && (event.part as Record<string, unknown>)?.status === "error")).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
