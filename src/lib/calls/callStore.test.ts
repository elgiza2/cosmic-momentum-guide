import { afterEach, describe, expect, it, vi } from "vitest";
import { calls } from "./callStore";
import type { AgentInfo } from "@/lib/agentsky/client";

const agent = { id: "bot", name: "Bot" } as AgentInfo;
const start = () => calls.start({ kind: "voice", agent, agentIds: ["bot"] });

afterEach(() => {
  calls.end();
  vi.useRealTimers();
});

describe("calls.start stale-call recovery", () => {
  it("second tap while a mounted call is open brings it back instead of replacing it", () => {
    start();
    const first = calls.get().active!;
    calls.markMounted(first.key);
    calls.minimize(true);
    start();
    expect(calls.get().active?.key).toBe(first.key);
    expect(calls.get().minimized).toBe(false);
  });

  it("a tap within the stale window is a no-op while the screen is still loading", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T10:00:00Z"));
    start();
    const first = calls.get().active!;
    vi.setSystemTime(new Date("2026-12-10T10:00:10Z"));
    start();
    expect(calls.get().active?.key).toBe(first.key);
  });

  it("replaces a never-mounted call after the stale window so a retry tap recovers", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T10:00:00Z"));
    start();
    const first = calls.get().active!;
    vi.setSystemTime(new Date("2026-12-10T10:00:21Z"));
    start();
    const second = calls.get().active!;
    expect(second.key).not.toBe(first.key);
    expect(calls.get().minimized).toBe(false);
  });

  it("a mounted call is never treated as stale", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T10:00:00Z"));
    start();
    const first = calls.get().active!;
    calls.markMounted(first.key);
    vi.setSystemTime(new Date("2026-12-10T10:00:30Z"));
    start();
    expect(calls.get().active?.key).toBe(first.key);
  });

  it("unmounting clears the mounted marker, so the call becomes stale again", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T10:00:00Z"));
    start();
    const first = calls.get().active!;
    calls.markMounted(first.key);
    calls.unmarkMounted(first.key);
    vi.setSystemTime(new Date("2026-12-10T10:00:21Z"));
    start();
    expect(calls.get().active?.key).not.toBe(first.key);
  });

  it("end() clears the call so a later call starts fresh", () => {
    start();
    const first = calls.get().active!;
    calls.markMounted(first.key);
    calls.end();
    expect(calls.get().active).toBeNull();
    start();
    expect(calls.get().active?.key).not.toBe(first.key);
  });
});
