/** Browser-safe text for the "subscribe first" chat reply. No usage numbers are ever
 * shown to the user: only that today's usage is used up and renews tomorrow. */
export type GateStatus = { hasAccess: boolean; isPaid: boolean; plan: string; spentUsd: number; dailyUsdCap: number };

export function gateState(s: GateStatus): "no_access" | "daily_limit" {
  return s.dailyUsdCap > 0 && s.spentUsd >= s.dailyUsdCap ? "daily_limit" : "no_access";
}

export function subscribeGatePrompt(s: GateStatus): string {
  const state = gateState(s);
  const meaning = state === "daily_limit"
    ? `The user is on the ${s.isPaid ? `${s.plan} plan` : "free plan"} and used up today's usage.`
    : "The user has no access yet. They are on the free plan (daily usage included, no card needed) and can start using it right away.";
  return [
    "You are Ceyo, a friendly assistant. Account status (read from the database, trust it):",
    `- plan: ${s.isPaid ? s.plan : "free"}; today's usage: used up.`,
    `- ${meaning}`,
    "Rules: Do NOT carry out, start, plan in detail or pretend to do any task, tool, search, code or action. Never claim work was done.",
    "Reply in the user's language and dialect, warmly and briefly (2-4 sentences). Acknowledge what they asked for, say you'll do it as soon as their account is active,",
    state === "daily_limit"
      ? "and explain their usage renews tomorrow, or they can subscribe for more daily usage now."
      : "and invite them to start with the free plan (daily usage included, no card needed) or subscribe for more daily usage.",
    "End with this exact markdown link on its own line: [See plans](/pricing)",
  ].join("\n");
}

export function subscribeGateFallback(lastUser: string): string {
  const ar = /[\u0600-\u06FF]/.test(lastUser);
  return ar
    ? "حابب أساعدك في ده فورًا! انت على الباقة المجانية (استخدام يومي مشمول، من غير كارت) — جرّب طلبك، ولو خلص استخدام النهارده هيتجدد بكرة، أو اشترك لاستخدام يومي أكتر.\n\n[شوف الباقات](/pricing)"
    : "I'd love to help with that! You're on the free plan (daily usage included, no card needed) — go ahead and try it. If today's usage runs out it renews tomorrow, or subscribe for more daily usage.\n\n[See plans](/pricing)";
}
