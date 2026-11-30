import { schedulerSecret } from "@/lib/ceyo/runtimeCredentials.server";

/** External cron services (cron-job.org) use the project secret CRON_JOB_SECRET; the stored credential stays valid too. */
export async function isSchedulerAuthorized(authorization: string | null): Promise<boolean> {
  if (!authorization?.startsWith("Bearer ")) return false;
  const given = authorization.slice(7);
  const external = process.env["CRON_JOB_SECRET"];
  if (external && external.length >= 16 && given === external) return true;
  const stored = await schedulerSecret().catch(() => null);
  return !!stored && given === stored;
}

/** True when an external scheduler can authenticate to the routines endpoint, so saved routines really run. */
export async function isSchedulerConfigured(): Promise<boolean> {
  if (process.env["CEYO_SCHEDULER_CONFIGURED"] === "true") return true;
  const external = process.env["CRON_JOB_SECRET"];
  if (external && external.length >= 16) return true;
  return !!(await schedulerSecret().catch(() => null));
}
