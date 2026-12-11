import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/ceyo-routines")({ server: { handlers: {
GET: async ({ request }) => {
  const { isSchedulerAuthorized } = await import("@/lib/ceyo/schedulerAuth.server");
  if (!(await isSchedulerAuthorized(request.headers.get("authorization")))) return new Response("Unauthorized", { status: 401 });
  // Connectivity/authentication probe only: never claims work or charges cards.
  return Response.json({ ok: true, mode: "probe" }, { headers: { "Cache-Control": "no-store" } });
}, POST: async ({ request }) => {
  const { isSchedulerAuthorized } = await import("@/lib/ceyo/schedulerAuth.server");
  if (!(await isSchedulerAuthorized(request.headers.get("authorization")))) return new Response("Unauthorized", { status: 401 });
  const { runDueRoutines } = await import("@/lib/ceyo/routines.server");
  const { runStaleJobs } = await import("@/lib/ceyo/backgroundJobs.server");
  const { syncPhoneCalls } = await import("@/lib/phone/telnyx.server");
  const { pollXMessages } = await import("@/lib/channels/xPoll.server");
  const { chargeDueCards } = await import("@/lib/payments/kashier.server");
  const { runSchedulerTasks } = await import("@/lib/ceyo/schedulerRunner");
  const origin = new URL(request.url).origin;
  const output = await runSchedulerTasks({ results: runDueRoutines, jobs: () => runStaleJobs(origin), phone: syncPhoneCalls, x: pollXMessages, cards: () => chargeDueCards(origin), trials: async () => { const { runTrialNotifications } = await import("@/lib/payments/trialNotifications.server"); return runTrialNotifications(origin); } });
  if (!output.ok) console.error("Scheduler services failed:", output.failed.join(", "));
  // A 503 records failure for operators; callers must not blindly replay this tick.
  return Response.json(output, { status: output.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
} } } });