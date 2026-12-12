import { afterEach, describe, expect, it, vi } from "vitest";
import { cerebrasRequest } from "./agentLoop.server";
import type { CerebrasKey } from "@/lib/keys/cerebrasKey";

const meta: CerebrasKey = { id: "env-meta", table: "env", api_key: "mr", failure_count: 0, provider: "compat", name: "meta", url: "https://api.meta.ai/v1/chat/completions", models: ["muse-spark-1.3-contributor"] };
const gemini: CerebrasKey = { id: "env-gemini", table: "env", api_key: "g", failure_count: 0, provider: "compat", name: "gemini", url: "https://gemini.test/chat", models: ["g-1", "g-2"] };
const groq: CerebrasKey = { id: "env-groq", table: "env", api_key: "q", failure_count: 0, provider: "compat", name: "groq", url: "https://groq.test/chat", models: ["q-1"] };

afterEach(() => vi.unstubAllGlobals());

describe("free provider failover", () => {
  it("Meta Model API leads: tools + tool_choice sent sanitized, reasoning_effort kept, 429 falls through to next provider", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("busy", { status: 429 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const tools = [{ type: "function", function: { name: "show_card", strict: true, parameters: { type: "object", additionalProperties: false, properties: { kind: { type: "string", default: "hotel" } }, required: ["kind"] } } }];
    const res = await cerebrasRequest([meta, gemini], JSON.stringify({ model: "x", messages: [], tools, tool_choice: { type: "function", function: { name: "show_card" } }, stream: true, reasoning_effort: "medium" }), new AbortController().signal);
    expect(res.status).toBe(200);
    expect(fetcher.mock.calls.map((c) => c[0])).toEqual(["https://api.meta.ai/v1/chat/completions", "https://gemini.test/chat"]);
    const sent = fetcher.mock.calls.map((c) => JSON.parse(c[1].body));
    expect(sent.map((b) => b.model)).toEqual(["muse-spark-1.3-contributor", "g-1"]);
    expect(sent[0].reasoning_effort).toBe("medium");
    expect(sent[0].tool_choice).toEqual({ type: "function", function: { name: "show_card" } });
    expect(sent[0].tools[0].function.strict).toBeUndefined();
    expect(sent[0].tools[0].function.parameters.additionalProperties).toBeUndefined();
    expect(sent[0].tools[0].function.parameters.properties.kind).toEqual({ type: "string" });
    expect(fetcher.mock.calls[0][1].headers.Authorization).toBe("Bearer mr");
  });
  it("tries each model of a busy provider, then moves to the next provider at once", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("busy", { status: 429 }))
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const res = await cerebrasRequest([gemini, groq], JSON.stringify({ model: "x", messages: [], tools: [], stream: true, stream_options: { include_usage: true } }), new AbortController().signal);
    expect(res.status).toBe(200);
    expect(fetcher.mock.calls.map((c) => c[0])).toEqual(["https://gemini.test/chat", "https://gemini.test/chat", "https://groq.test/chat"]);
    const sent = fetcher.mock.calls.map((c) => JSON.parse(c[1].body));
    expect(sent.map((b) => b.model)).toEqual(["g-1", "g-2", "q-1"]);
    // Provider-specific extras and empty tool lists are not sent to the free providers.
    expect(sent[0].stream_options).toBeUndefined();
    expect(sent[0].tools).toBeUndefined();
    expect(fetcher.mock.calls[2][1].headers.Authorization).toBe("Bearer q");
  });
  it("Cerebras 429/402 rotate to Gemini instead of waiting or dying", async () => {
    // 429: jump straight to the different provider, no Retry-After wait.
    const limited = vi.fn()
      .mockResolvedValueOnce(new Response("limit", { status: 429, headers: { "retry-after": "30" } }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", limited);
    const res = await cerebrasRequest(["cb1", "cb2", gemini], JSON.stringify({ model: "qwen-3.8-27b", messages: [] }), new AbortController().signal);
    expect(res.status).toBe(200);
    expect(limited.mock.calls.map((c) => c[0])).toEqual(["https://api.cerebras.ai/v1/chat/completions", "https://gemini.test/chat"]);
    expect(JSON.parse(limited.mock.calls[1][1].body).model).toBe("g-1");
    // 402 on every Cerebras key/model still lands on Gemini.
    const dead = vi.fn()
      .mockResolvedValueOnce(new Response("insufficient_quota", { status: 402 }))
      .mockResolvedValueOnce(new Response("insufficient_quota", { status: 402 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", dead);
    const res2 = await cerebrasRequest(["cb1", gemini], JSON.stringify({ model: "qwen-3.8-27b", messages: [] }), new AbortController().signal);
    expect(res2.status).toBe(200);
    expect(dead.mock.calls.at(-1)![0]).toBe("https://gemini.test/chat");
  });
  it("Gemini 429 tries its next model, then the next provider", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("quota", { status: 429 }))
      .mockResolvedValueOnce(new Response("quota", { status: 429 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const res = await cerebrasRequest([gemini, groq], JSON.stringify({ model: "x", messages: [] }), new AbortController().signal);
    expect(res.status).toBe(200);
    expect(fetcher.mock.calls.map((c) => JSON.parse(c[1].body).model)).toEqual(["g-1", "g-2", "q-1"]);
  });
  it("sends tools to Gemini with sanitized schemas", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const tools = [
      { type: "function", function: { name: "web_search", strict: true, parameters: { type: "object", additionalProperties: false, properties: { query: { type: "string", default: "x" } }, required: ["query"] } } },
      { type: "function", function: { name: "ping", parameters: { type: "object", properties: {} } } },
    ];
    await cerebrasRequest([gemini], JSON.stringify({ model: "x", messages: [], tools, stream: true }), new AbortController().signal);
    const sent = JSON.parse(fetcher.mock.calls[0][1].body);
    expect(sent.tools[0].function.strict).toBeUndefined();
    expect(sent.tools[0].function.parameters.additionalProperties).toBeUndefined();
    expect(sent.tools[0].function.parameters.properties.query).toEqual({ type: "string" });
    expect(sent.tools[0].function.parameters.required).toEqual(["query"]);
    expect(Object.keys(sent.tools[1].function.parameters.properties)).toEqual(["_unused"]);
  });
  it("skips a provider whose key is rejected", async () => {
    // A rejected key fails every model on that provider, so it moves straight
    // to the next provider instead of retrying the same key per model.
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("bad key", { status: 401 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const res = await cerebrasRequest([gemini, groq], JSON.stringify({ model: "x", messages: [] }), new AbortController().signal);
    expect(res.status).toBe(200);
    expect(fetcher.mock.calls.at(-1)![0]).toBe("https://groq.test/chat");
  });
});
