/** Browser-safe text for the "subscribe first" chat reply. */
export type GateStatus = { hasAccess: boolean; isPaid: boolean; plan: string; tokensToday: number; tokenLimit: number };

export function gateState(s: GateStatus): "no_access" | "daily_limit" {
  return s.tokenLimit > 0 && s.tokensToday >= s.tokenLimit ? "daily_limit" : "no_access";
}

export function subscribeGatePrompt(s: GateStatus): string {
  const state = gateState(s);
  const meaning = state === "daily_limit"
    ? `The user is on the ${s.isPaid ? `${s.plan} plan` : "free plan"} and used today's ${s.tokenLimit.toLocaleString("en-US")}-token allowance.`
    : "The user has no access yet. They are on the free plan (50,000 tokens a day, no card needed) and can start using it right away.";
  return [
    "You are Ceyo, a friendly assistant. Account status (read from the database, trust it):",
    `- plan: ${s.isPaid ? s.plan : "free"}; daily token limit: ${s.tokenLimit.toLocaleString("en-US")}; used today: ${s.tokensToday.toLocaleString("en-US")}.`,
    `- ${meaning}`,
    "Rules: Do NOT carry out, start, plan in detail or pretend to do any task, tool, search, code or action. Never claim work was done.",
    "Reply in the user's language and dialect, warmly and briefly (2-4 sentences). Acknowledge what they asked for, say you'll do it as soon as their account is active,",
    state === "daily_limit"
      ? "and explain their limit renews tomorrow, or they can subscribe for a higher daily limit now."
      : "and invite them to start with the free plan (50,000 tokens a day, no card needed) or subscribe for a higher daily limit.",
    "End with this exact markdown link on its own line: [See plans](/pricing)",
  ].join("\n");
}

export function subscribeGateFallback(lastUser: string): string {
  const ar = /[\u0600-\u06FF]/.test(lastUser);
  return ar
    ? "حابب أساعدك في ده فورًا! انت على الباقة المجانية (50,000 توكن في اليوم، من غير كارت) — جرّب طلبك، ولو خلصت توكنات النهارده هتتجدد بكرة، أو اشترك لحد يومي أعلى.\n\n[شوف الباقات](/pricing)"
    : "I'd love to help with that! You're on the free plan (50,000 tokens a day, no card needed) — go ahead and try it. If today's tokens run out they renew tomorrow, or subscribe for a higher daily limit.\n\n[See plans](/pricing)";
}
