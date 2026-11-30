import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ secret: vi.fn(), routines: vi.fn(), jobs: vi.fn(), phone: vi.fn(), x: vi.fn(), cards: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("@/lib/ceyo/runtimeCredentials.server", () => ({ schedulerSecret: mocks.secret }));
vi.mock("@/lib/ceyo/routines.server", () => ({ runDueRoutines: mocks.routines }));
vi.mock("@/lib/ceyo/backgroundJobs.server", () => ({ runStaleJobs: mocks.jobs }));
vi.mock("@/lib/phone/telnyx.server", () => ({ syncPhoneCalls: mocks.phone }));
vi.mock("@/lib/channels/xPoll.server", () => ({ pollXMessages: mocks.x }));
vi.mock("@/lib/payments/kashier.server", () => ({ chargeDueCards: mocks.cards }));
import { Route } from "@/routes/api/public/ceyo-routines";
const route = Route as unknown as { server: { handlers: Record<"GET" | "POST", (input: { request: Request }) => Promise<Response>> } };
function request(method: string, authorized = true) {
  return new Request("https://example.test/api/public/ceyo-routines", { method, headers: authorized ? { authorization: "Bearer test-scheduler-secret" } : {} });
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.secret.mockResolvedValue("test-scheduler-secret");
  for (const run of [mocks.routines, mocks.jobs, mocks.phone, mocks.x, mocks.cards]) run.mockResolvedValue([]);
});
describe("authenticated scheduler callback", () => {
  it("accepts the external cron secret and rejects a wrong one", async () => {
    vi.stubEnv("CRON_JOB_SECRET", "external-cron-secret-1234");
    const ok = new Request("https://example.test/api/public/ceyo-routines", { headers: { authorization: "Bearer external-cron-secret-1234" } });
    const bad = new Request("https://example.test/api/public/ceyo-routines", { headers: { authorization: "Bearer wrong-secret-value-0000" } });
    expect((await route.server.handlers.GET({ request: ok })).status).toBe(200);
    expect((await route.server.handlers.GET({ request: bad })).status).toBe(401);
    vi.unstubAllEnvs();
  });
  it("probes authentication without executing routines, jobs, calls, messages or payments", async () => {
    const response = await route.server.handlers.GET({ request: request("GET") });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, mode: "probe" });
    for (const run of [mocks.routines, mocks.jobs, mocks.phone, mocks.x, mocks.cards]) expect(run).not.toHaveBeenCalled();
  });
  it.each(["GET", "POST"] as const)("denies unauthenticated %s before work starts", async (method) => {
    expect((await route.server.handlers[method]({ request: request(method, false) })).status).toBe(401);
    for (const run of [mocks.routines, mocks.jobs, mocks.phone, mocks.x, mocks.cards]) expect(run).not.toHaveBeenCalled();
  });
  it("returns failure for an unavailable service while independent work still runs once", async () => {
    mocks.routines.mockRejectedValue(new Error("unavailable"));
    const response = await route.server.handlers.POST({ request: request("POST") });
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ ok: false, failed: ["results"], jobs: [] });
    for (const run of [mocks.routines, mocks.jobs, mocks.phone, mocks.x, mocks.cards]) expect(run).toHaveBeenCalledTimes(1);
  });
});