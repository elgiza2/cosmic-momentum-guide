import { describe, expect, it, vi } from "vitest";
import { runSchedulerTasks, type SchedulerTasks } from "./schedulerRunner";

function tasks(): SchedulerTasks {
  return { results: vi.fn(async () => []), jobs: vi.fn(async () => []), phone: vi.fn(async () => []), x: vi.fn(async () => ({ processed: 0 })), cards: vi.fn(async () => []) };
}
describe("scheduler tick isolation", () => {
  it("records a failed service without discarding independent results or retrying", async () => {
    const calls = tasks();
    calls.results = vi.fn(async () => { throw new Error("Database unavailable"); });
    calls.jobs = vi.fn(async () => [{ id: "job", status: "completed" }]);
    const result = await runSchedulerTasks(calls);
    expect(result.ok).toBe(false);
    expect(result.failed).toEqual(["results"]);
    expect(result.jobs).toEqual([{ id: "job", status: "completed" }]);
    for (const run of Object.values(calls)) expect(run).toHaveBeenCalledTimes(1);
  });
  it("reports a resolved error response as a failure", async () => {
    const calls = tasks();
    calls.x = vi.fn(async () => ({ error: true }));
    expect(await runSchedulerTasks(calls)).toMatchObject({ ok: false, failed: ["x"] });
  });
  it("reports success only when every service succeeds", async () => {
    expect(await runSchedulerTasks(tasks())).toMatchObject({ ok: true, failed: [] });
  });
});