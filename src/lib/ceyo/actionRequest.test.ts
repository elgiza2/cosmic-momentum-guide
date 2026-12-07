import { describe, expect, it } from "vitest";
import { looksLikeActionRequest } from "./selfHealing";
import { rotateChain, STREAM_FIRST_CHUNK_MS, STREAM_STALL_MS } from "./agentLoop.server";

describe("looksLikeActionRequest", () => {
  it("detects requests to do something", () => {
    expect(looksLikeActionRequest("Search the web for today's tech news")).toBe(true);
    expect(looksLikeActionRequest("ابحثلي عن أسعار الذهب النهارده")).toBe(true);
    expect(looksLikeActionRequest("اعملي ملف PDF بخطة الإطلاق")).toBe(true);
    expect(looksLikeActionRequest("open https://example.com and tell me the title")).toBe(true);
  });
  it("leaves plain conversation alone", () => {
    expect(looksLikeActionRequest("ازيك عامل ايه")).toBe(false);
    expect(looksLikeActionRequest("hi, how are you?")).toBe(false);
    expect(looksLikeActionRequest("ok")).toBe(false);
  });
});

describe("model failover", () => {
  it("rotates the chain after a dead stream", () => {
    expect(rotateChain(["a", "b", "c"], 0)).toEqual(["a", "b", "c"]);
    expect(rotateChain(["a", "b", "c"], 1)).toEqual(["b", "c", "a"]);
    expect(rotateChain(["a", "b", "c"], 4)).toEqual(["b", "c", "a"]);
  });
  it("does not leave the user on a spinner for minutes", () => {
    expect(STREAM_FIRST_CHUNK_MS).toBeLessThanOrEqual(60_000);
    expect(STREAM_STALL_MS).toBeLessThanOrEqual(60_000);
  });
});
