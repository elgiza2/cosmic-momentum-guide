/** Scheduler task for the 7-day free Plus trial: day-2 offer message,
 * 24-hours-before-expiry warning, and the expiry sweep back to free.
 *
 * Delivery is claimed atomically in `trial_notifications` (primary key
 * user_id+kind) before anything is sent, so overlapping ticks cannot send the
 * same message twice. A failed send releases its claim so the next hourly tick
 * can retry inside the window. No card exists for a trial, so expiry can never
 * charge anyone — it only flips the subscription row and profile back to free.
 *
 * Until the Lovable schema request is applied (trial_notifications table +
 * subscriptions.status), this returns a `skipped` result instead of failing
 * every scheduler tick. */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { sendPhonePush } from "@/lib/ceyo/phonePush.server";

export type TrialNotificationKind = "day2" | "expiry24h";
type TrialRow = { user_id: string; created_at: string; current_period_end: string };

const HOUR = 3_600_000;
const db = () => supabaseAdmin as any;

/** Which message (if any) is due for a trial at `now`. Day 2 = age 24–48h;
 * expiry warning = 0–24h remaining. Expired trials get neither. */
export function trialNotificationDue(startedAt: string, endsAt: string, now: Date): TrialNotificationKind | null {
  const start = new Date(startedAt).getTime();
  const end = new Date(endsAt).getTime();
  const t = now.getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= t) return null;
  if (end - t <= 24 * HOUR) return "expiry24h";
  if (t - start >= 24 * HOUR && t - start < 48 * HOUR) return "day2";
  return null;
}

export function trialPushText(kind: TrialNotificationKind, ar: boolean): string {
  if (kind === "day2") return ar
    ? "انت في اليوم التاني من تجربة Plus المجانية. اشترك قبل ما تخلص وخد خصم ٥٠٪ على أول شهر — 10 دولار بدل 20."
    : "You're on day 2 of your free Plus trial. Subscribe before it ends for 50% off your first month — $10 instead of $20.";
  return ar
    ? "تجربة Plus المجانية بتخلص بكرة. اشترك دلوقتي بخصم ٥٠٪ على أول شهر، أو ارجع للباقة المجانية من غير أي خصم."
    : "Your free Plus trial ends tomorrow. Subscribe now for 50% off your first month, or return to the free plan with no charge.";
}

function schemaMissing(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return ["42P01", "42703", "PGRST204", "PGRST205"].includes(String(error.code || ""))
    || /trial_notifications|column .*status|relation .* does not exist/i.test(String(error.message || ""));
}

async function expireTrial(row: TrialRow, now: Date): Promise<boolean> {
  const { data, error } = await db().from("subscriptions")
    .update({ status: "cancelled", updated_at: now.toISOString() })
    .eq("user_id", row.user_id).eq("status", "trialing").eq("provider", "trial")
    .lte("current_period_end", now.toISOString()).select("user_id");
  if (error) throw new Error(error.message || "Trial expiry failed");
  if (!data?.length) return false; // converted/cancelled concurrently — not ours to expire
  await db().from("profiles").update({ plan: "free" }).eq("id", row.user_id).eq("plan", "plus");
  return true;
}

async function deliver(row: TrialRow, kind: TrialNotificationKind, origin: string): Promise<"sent" | "duplicate" | "failed"> {
  const claim = await db().from("trial_notifications")
    .insert({ user_id: row.user_id, kind, channel: "pending" });
  if (claim.error) {
    if (String(claim.error.code) === "23505") return "duplicate";
    throw new Error(claim.error.message || "Trial notification claim failed");
  }
  try {
    const [{ data: profile }, { data: settings }, { data: authUser }] = await Promise.all([
      db().from("profiles").select("display_name, language").eq("id", row.user_id).maybeSingle(),
      db().from("user_settings").select("language").eq("user_id", row.user_id).maybeSingle(),
      supabaseAdmin.auth.admin.getUserById(row.user_id),
    ]);
    const language = String(settings?.language || profile?.language || "en");
    const ar = language.startsWith("ar");
    const actionUrl = /^https:\/\/(web\.ceyo\.si|ceyo\.si|app\.ceyo\.si)$/.test(origin)
      ? `${origin}/settings/plans` : "https://web.ceyo.si/settings/plans";
    let emailSent = false;
    const email = authUser?.user?.email;
    if (email) {
      const result = await sendTemplateEmail(kind === "day2" ? "trial_day2" : "trial_expiry_24h", email, {
        templateData: { name: profile?.display_name || "", language, trialEndsAt: row.current_period_end, actionUrl },
        idempotencyKey: `trial-${kind}-${row.user_id}`,
      });
      emailSent = result.sent;
    }
    const pushed = await sendPhonePush(row.user_id, {
      kind: "message", id: `trial-${kind}-${row.user_id}`, botName: "Ceyo",
      text: trialPushText(kind, ar), path: "/settings/plans",
    });
    if (!emailSent && pushed === 0) {
      // Nothing reached the user: release the claim so the next tick retries.
      await db().from("trial_notifications").delete().eq("user_id", row.user_id).eq("kind", kind);
      return "failed";
    }
    const channel = emailSent && pushed > 0 ? "email+push" : emailSent ? "email" : "push";
    await db().from("trial_notifications").update({ channel }).eq("user_id", row.user_id).eq("kind", kind);
    return "sent";
  } catch (e) {
    await db().from("trial_notifications").delete().eq("user_id", row.user_id).eq("kind", kind);
    console.error("Trial notification failed:", e instanceof Error ? e.message : "unknown error");
    return "failed";
  }
}

/** One scheduler tick. Requires an at-least-hourly tick so the 24h window is hit. */
export async function runTrialNotifications(origin: string, now = new Date()) {
  const { data, error } = await db().from("subscriptions")
    .select("user_id, created_at, current_period_end")
    .eq("status", "trialing").eq("provider", "trial").limit(500);
  if (error) {
    if (schemaMissing(error)) return { skipped: true, reason: "trial schema not applied yet", checked: 0, day2: 0, expiry24h: 0, expired: 0, failed: 0 };
    throw new Error(error.message || "Trial lookup failed");
  }
  const rows = (data ?? []) as TrialRow[];
  const out = { checked: rows.length, day2: 0, expiry24h: 0, expired: 0, failed: 0 };
  for (const row of rows) {
    try {
      if (new Date(row.current_period_end).getTime() <= now.getTime()) {
        if (await expireTrial(row, now)) out.expired++;
        continue;
      }
      const kind = trialNotificationDue(row.created_at, row.current_period_end, now);
      if (!kind) continue;
      const result = await deliver(row, kind, origin);
      if (result === "sent") out[kind]++;
      else if (result === "failed") out.failed++;
    } catch (e) {
      if (schemaMissing(e as { code?: string; message?: string })) return { skipped: true, reason: "trial schema not applied yet", ...out };
      out.failed++;
      console.error("Trial tick row failed:", e instanceof Error ? e.message : "unknown error");
    }
  }
  return out;
}
