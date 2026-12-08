import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import type { UsageStatus } from "./usage";
import { dailyUsdLimitForPlan } from "@/lib/payments/plans";
import { z } from "zod";
const statusSchema = z.object({ plan: z.string(), isPaid: z.boolean(), hasAccess: z.boolean().optional(), trialActive: z.boolean().optional(), trialEndsAt: z.string().nullable().optional(), trialUsed: z.boolean().optional(), spentUsd: z.number().nonnegative().optional(), dailyUsdCap: z.number().positive().optional(), allowanceUsd: z.number().nonnegative().optional(), remainingUsd: z.number().nonnegative().optional(), stepUsd: z.number().positive().optional() });
export const getUsageStatus = createServerFn({ method: "POST" }).handler(async (): Promise<UsageStatus> => {
  const { authenticate } = await import("./auth.server");
  const { db } = await authenticate(getRequest());
  setResponseHeader("Cache-Control", "no-store");
  const { data, error } = await db.rpc("agent_usage_status");
  if (error || !data) throw new Error("Could not load usage. Please try again.");
  const parsed = statusSchema.parse(data);
  const trialActive = parsed.trialActive === true;
  // Access is decided by the database, never the browser (see usage.server.ts).
  // The cap is an internal daily USD consumption cap; the app-side map is only
  // a fallback until the database RPCs are updated to the consumption model.
  const dailyUsdCap = parsed.dailyUsdCap ?? parsed.allowanceUsd ?? dailyUsdLimitForPlan(parsed.plan);
  const spentUsd = parsed.spentUsd ?? 0;
  return { plan: parsed.plan, isPaid: parsed.isPaid, hasAccess: parsed.hasAccess === true, trialActive, trialEndsAt: parsed.trialEndsAt ?? null, trialUsed: parsed.trialUsed !== false, spentUsd, dailyUsdCap, remainingUsd: Math.max(0, dailyUsdCap - spentUsd), stepUsd: parsed.stepUsd ?? 0.01 };
});
