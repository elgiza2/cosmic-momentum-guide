import { afterEach, describe, expect, it, vi } from "vitest";
import { DAILY_LIMIT_MESSAGE, FREE_BOT_LIMIT, FREE_DAILY_USD_CAP, NO_ACCESS_MESSAGE, blockedMessage, dailyLimitForPlan, isUsageExhausted, usageMessageText, usagePercent, type UsageStatus } from "./usage";
import { dailyUsdLimitForPlan, PLAN_DAILY_USD_LIMITS } from "@/lib/payments/plans";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc } }));
import { assertBotSlotAvailable, chargeUsage, checkUsageAvailable, usageFailure } from "./usage.server";
import { createClient } from "@supabase/supabase-js";
/** PLACEHOLDER caps (free $2 / Plus $10 / Pro $30 / Ultra $60 per day) — internal only,
 * to be confirmed by Hamza. Tests pin the placeholder values so a silent change fails loudly. */
const balance: UsageStatus = { plan: "free", isPaid: false, hasAccess: false, trialActive: false, trialEndsAt: null, trialUsed: false, spentUsd: 0, dailyUsdCap: 2, remainingUsd: 2, stepUsd: 0.01 };
describe("Usage percentage", () => {
  it.each([10, 20, 50, 70, 90, 100])("reports %i percent without converting it into credits", (percentage) => {
    expect(usagePercent({ ...balance, spentUsd: 2 * percentage / 100 })).toBe(percentage);
  });
  it("bounds usage at 100 percent", () => { expect(usagePercent({ ...balance, spentUsd: 2.06 })).toBe(100); });
});
describe("Free tier and tiered daily USD caps", () => {
  it("caps the free tier at $2 of consumption a day (placeholder)", () => {
    expect(FREE_DAILY_USD_CAP).toBe(2);
    expect(PLAN_DAILY_USD_LIMITS.free).toBe(2);
    expect(dailyUsdLimitForPlan("free")).toBe(2);
    expect(dailyUsdLimitForPlan(null)).toBe(2);
    expect(dailyUsdLimitForPlan("unknown-plan")).toBe(2);
  });
  it("raises the daily USD cap per paid plan (placeholders)", () => {
    expect(dailyUsdLimitForPlan("plus")).toBe(10);
    expect(dailyUsdLimitForPlan("pro")).toBe(30);
    expect(dailyUsdLimitForPlan("ultra")).toBe(60);
    expect(dailyLimitForPlan("pro")).toBe(30);
    expect(PLAN_DAILY_USD_LIMITS).toEqual({ free: 2, plus: 10, pro: 30, ultra: 60 });
  });
  it("limits the free plan to one bot", () => { expect(FREE_BOT_LIMIT).toBe(1); });
  it("blocks with the free-plan message, never a trial message", () => {
    expect(blockedMessage({ ...balance, hasAccess: false })).toBe(NO_ACCESS_MESSAGE);
    expect(blockedMessage({ ...balance, hasAccess: true, spentUsd: 2, dailyUsdCap: 2 })).toBe(DAILY_LIMIT_MESSAGE);
    expect(blockedMessage({ ...balance, hasAccess: true, spentUsd: 0.1, dailyUsdCap: 2 })).toBe(NO_ACCESS_MESSAGE);
  });
  it("translates the usage messages to Arabic and never shows trial text or token numbers", () => {
    expect(usageMessageText(DAILY_LIMIT_MESSAGE, true)).toContain("بكرة");
    expect(usageMessageText(NO_ACCESS_MESSAGE, true)).toContain("استخدام يومي");
    expect(usageMessageText(NO_ACCESS_MESSAGE, true)).not.toContain("توكن");
    expect(usageMessageText(NO_ACCESS_MESSAGE, false)).toContain("daily usage included");
    expect(usageMessageText("Your 3-day free trial has ended. Subscribe to continue.", false)).toBe(NO_ACCESS_MESSAGE);
    expect(usageMessageText("Your 3-day free trial has ended. Subscribe to continue.", true)).not.toContain("تجربة");
  });
  it("still counts legacy trial messages as exhaustion (database may return them until updated)", () => {
    expect(isUsageExhausted(DAILY_LIMIT_MESSAGE)).toBe(true);
    expect(isUsageExhausted("Your 3-day free trial has ended. Subscribe to continue.")).toBe(true);
    expect(isUsageExhausted("Could not check usage")).toBe(false);
  });
});
describe("Usage enforcement", () => {
  afterEach(() => vi.clearAllMocks());
  it("stops an exhausted account instead of invoking more AI", async () => {
    rpc.mockResolvedValue({ data: { ok: false, code: "balance_exhausted" }, error: null });
    await expect(chargeUsage("owner", "operation")).rejects.toThrow("free plan");
    expect(rpc).toHaveBeenCalledWith("charge_agent_usage", { p_user_id: "owner", p_operation_key: "operation" });
  });
  it("fails closed on a missing accounting service", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "offline" } });
    await expect(chargeUsage("owner", "operation")).rejects.toThrow("Could not check usage");
  });
  it("rejects exhausted access-token requests before provider work", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue({ data: { isPaid: false, remainingUsd: 0, stepUsd: 0.01 }, error: null, count: null, status: 200, statusText: "OK" });
    await expect(checkUsageAvailable(db)).rejects.toThrow("free plan");
  });
  it("blocks a free user without access even with a remaining allowance", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue({ data: { isPaid: false, remainingUsd: 0.01, stepUsd: 0.01 }, error: null, count: null, status: 200, statusText: "OK" });
    await expect(checkUsageAvailable(db)).rejects.toThrow("free plan");
  });
  it("allows an active paid subscription without free allowance", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue({ data: { isPaid: true, hasAccess: true, remainingUsd: 0, stepUsd: 0.01 }, error: null, count: null, status: 200, statusText: "OK" });
    await expect(checkUsageAvailable(db)).resolves.toBeUndefined();
  });
  it("does not disguise an accounting outage as exhaustion", () => {
    expect(usageFailure(new Error("Could not check usage")).status).toBe(503);
    expect(usageFailure(new Error(DAILY_LIMIT_MESSAGE)).status).toBe(402);
    expect(usageFailure(new Error("Your 3-day free trial has ended. Subscribe to continue.")).status).toBe(402);
  });
});
describe("Free plan access (no trial)", () => {
  it("lets a free user the database grants access use the bots", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue({ data: { isPaid: false, hasAccess: true, remainingUsd: 0, stepUsd: 0.01 }, error: null, count: null, status: 200, statusText: "OK" });
    await expect(checkUsageAvailable(db)).resolves.toBeUndefined();
  });
  it("trusts the database access flag instead of legacy trial flags", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue({ data: { isPaid: false, hasAccess: true, trialActive: false, remainingUsd: 0, stepUsd: 0.01 }, error: null, count: null, status: 200, statusText: "OK" });
    await expect(checkUsageAvailable(db)).resolves.toBeUndefined();
  });
  it("blocks a user the database denies, with the free-plan message", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue({ data: { isPaid: false, hasAccess: false, remainingUsd: 0, stepUsd: 0.01 }, error: null, count: null, status: 200, statusText: "OK" });
    await expect(checkUsageAvailable(db)).rejects.toThrow("free plan");
  });
});
describe("Daily USD cap", () => {
  afterEach(() => vi.clearAllMocks());
  it("stops a user at the daily cap and says it renews tomorrow", async () => {
    rpc.mockResolvedValue({ data: { ok: false, code: "daily_limit" }, error: null });
    await expect(chargeUsage("owner", "operation")).rejects.toThrow("renews tomorrow");
  });
  it("answers a legacy trial_not_started code with the free-plan message, not a card request", async () => {
    rpc.mockResolvedValue({ data: { ok: false, code: "trial_not_started" }, error: null });
    await expect(chargeUsage("owner", "operation")).rejects.toThrow("free plan");
    await expect(chargeUsage("owner", "operation")).rejects.toThrow("no card needed");
    await expect(chargeUsage("owner", "operation")).rejects.not.toThrow(/link a card|add a card|card required/i);
  });
  it("treats the daily cap as a usage stop (402), not an outage", () => {
    expect(usageFailure(new Error(DAILY_LIMIT_MESSAGE)).status).toBe(402);
  });
});
describe("Free-plan bot limit", () => {
  afterEach(() => vi.clearAllMocks());
  const usageRow = (isPaid: boolean) => ({ data: { isPaid, hasAccess: true, remainingUsd: 0, stepUsd: 0.01 }, error: null, count: null, status: 200, statusText: "OK" });
  const botCount = (count: number) => ({ select: () => ({ eq: () => Promise.resolve({ count, error: null }) }) });
  it("blocks a free user who already has one bot", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue(usageRow(false));
    vi.spyOn(db, "from").mockReturnValue(botCount(1) as never);
    await expect(assertBotSlotAvailable(db, "owner")).rejects.toThrow("free plan includes one bot");
  });
  it("allows a free user with no bots yet (onboarding primary bot)", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue(usageRow(false));
    vi.spyOn(db, "from").mockReturnValue(botCount(0) as never);
    await expect(assertBotSlotAvailable(db, "owner")).resolves.toBeUndefined();
  });
  it("does not count bots for paid users", async () => {
    const db = createClient("https://example.supabase.co", "test");
    vi.spyOn(db, "rpc").mockResolvedValue(usageRow(true));
    const from = vi.spyOn(db, "from").mockReturnValue(botCount(5) as never);
    await expect(assertBotSlotAvailable(db, "owner")).resolves.toBeUndefined();
    expect(from).not.toHaveBeenCalled();
  });
});
