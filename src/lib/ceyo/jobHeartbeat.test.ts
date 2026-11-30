import { afterEach, describe, expect, it, vi } from "vitest";
import { startJobHeartbeat } from "./jobHeartbeat";

afterEach(() => vi.useRealTimers());
describe("background liveness during quiet tool calls", () => {
  it("saves a heartbeat without receiving any model events and stops after cleanup", async () => {
    vi.useFakeTimers();
    const update = vi.fn(async () => {});
    const stop = startJobHeartbeat(update, vi.fn());
    await vi.advanceTimersByTimeAsync(150_000);
    expect(update).toHaveBeenCalledTimes(5);
    await stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(update).toHaveBeenCalledTimes(5);
  });
  it("never overlaps writes when the database is slow", async () => {
    vi.useFakeTimers();
    let release: (() => void) | undefined;
    const update = vi.fn(() => new Promise<void>((resolve) => { release = resolve; }));
    const stop = startJobHeartbeat(update, vi.fn());
    await vi.advanceTimersByTimeAsync(90_000);
    expect(update).toHaveBeenCalledTimes(1);
    release?.();
    await stop();
  });
  it("reports heartbeat failure instead of silently discarding it", async () => {
    vi.useFakeTimers();
    const report = vi.fn();
    const stop = startJobHeartbeat(async () => { throw new Error("offline"); }, report);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(report).toHaveBeenCalledTimes(1);
    await stop();
  });
});