import { afterEach, describe, expect, it, vi } from "vitest";
import { cerebrasRequest } from "./agentLoop.server";
import type { CerebrasKey } from "@/lib/keys/cerebrasKey";

const gemini: CerebrasKey = { id: "env-gemini", table: "env", api_key: "g", failure_count: 0, provider: "compat", name: "gemini", url: "https://gemini.test/chat", models: ["g-1", "g-2"] };
const groq: CerebrasKey = { id: "env-groq", table: "env", api_key: "q", failure_count: 0, provider: "compat", name: "groq", url: "https://groq.test/chat", models: ["q-1"] };

afterEach(() => vi.unstubAllGlobals());

describe("free provider failover", () => {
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
  it("skips a provider whose key is rejected", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("bad key", { status: 401 }))
      .mockResolvedValueOnce(new Response("bad key", { status: 401 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const res = await cerebrasRequest([gemini, groq], JSON.stringify({ model: "x", messages: [] }), new AbortController().signal);
    expect(res.status).toBe(200);
    expect(fetcher.mock.calls.at(-1)![0]).toBe("https://groq.test/chat");
  });
});
