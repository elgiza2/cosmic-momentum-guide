import { afterEach, describe, expect, it, vi } from "vitest";
import { DAILY_LIMIT_MESSAGE, FREE_BOT_LIMIT, FREE_DAILY_TOKEN_LIMIT, NO_ACCESS_MESSAGE, blockedMessage, dailyLimitForPlan, isUsageExhausted, usageMessageText, usagePercent, type UsageStatus } from "./usage";
import { dailyTokenLimitForPlan } from "@/lib/payments/plans";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc } }));
import { assertBotSlotAvailable, chargeUsage, checkUsageAvailable, usageFailure } from "./usage.server";
import { createClient } from "@supabase/supabase-js";
const balance: UsageStatus = { plan: "free", isPaid: false, hasAccess: false, trialActive: false, trialEndsAt: null, trialUsed: false, tokensToday: 0, tokenLimit: 50_000, allowanceUsd: 0.05, spentUsd: 0, remainingUsd: 0.05, stepUsd: 0.01 };
describe("Usage percentage", () => {
  it.each([10, 20, 50, 70, 90, 100])("reports %i percent without converting it into credits", (percentage) => {
    expect(usagePercent({ ...balance, spentUsd: 0.05 * percentage / 100 })).toBe(percentage);
  });
  it("bounds usage at 100 percent", () => { expect(usagePercent({ ...balance, spentUsd: 0.06 })).toBe(100); });
});
describe("Free tier and tiered daily caps", () => {
  it("caps the free tier at 50,000 tokens a day", () => {
    expect(FREE_DAILY_TOKEN_LIMIT).toBe(50_000);
    expect(dailyTokenLimitForPlan("free")).toBe(50_000);
    expect(dailyTokenLimitForPlan(null)).toBe(50_000);
    expect(dailyTokenLimitForPlan("unknown-plan")).toBe(50_000);
  });
  it("raises the daily cap per paid plan", () => {
    expect(dailyTokenLimitForPlan("plus")).toBe(250_000);
    expect(dailyTokenLimitForPlan("pro")).toBe(500_000);
    expect(dailyTokenLimitForPlan("ultra")).toBe(1_000_000);
    expect(dailyLimitForPlan("pro")).toBe(500_000);
  });
  it("limits the free plan to one bot", () => { expect(FREE_BOT_LIMIT).toBe(1); });
  it("blocks with the free-plan message, never a trial message", () => {
    expect(blockedMessage({ ...balance, hasAccess: false })).toBe(NO_ACCESS_MESSAGE);
    expect(blockedMessage({ ...balance, hasAccess: true, tokensToday: 50_000, tokenLimit: 50_000 })).toBe(DAILY_LIMIT_MESSAGE);
    expect(blockedMessage({ ...balance, hasAccess: true, tokensToday: 10, tokenLimit: 50_000 })).toBe(NO_ACCESS_MESSAGE);
  });
  it("translates the usage messages to Arabic and never shows trial text", () => {
    expect(usageMessageText(DAILY_LIMIT_MESSAGE, true)).toContain("بكرة");
    expect(usageMessageText(NO_ACCESS_MESSAGE, true)).toContain("50,000 توكن");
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
    vi.spyOn(db, "rpc").mockResolvedValue({ data: { isPaid: true, remainingUsd: 0, stepUsd: 0.01 }, error: null, count: null, status: 200, statusText: "OK" });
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
describe("Daily token limit", () => {
  afterEach(() => vi.clearAllMocks());
  it("stops a user at the daily limit and says it renews tomorrow", async () => {
    rpc.mockResolvedValue({ data: { ok: false, code: "daily_limit" }, error: null });
    await expect(chargeUsage("owner", "operation")).rejects.toThrow("renews tomorrow");
  });
  it("answers a legacy trial_not_started code with the free-plan message, not a card request", async () => {
    rpc.mockResolvedValue({ data: { ok: false, code: "trial_not_started" }, error: null });
    await expect(chargeUsage("owner", "operation")).rejects.toThrow("free plan");
    await expect(chargeUsage("owner", "operation")).rejects.toThrow("no card needed");
    await expect(chargeUsage("owner", "operation")).rejects.not.toThrow(/link a card|add a card|card required/i);
  });
  it("treats the daily limit as a usage stop (402), not an outage", () => {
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
