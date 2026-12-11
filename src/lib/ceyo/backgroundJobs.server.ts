/** Free built-in background jobs (replaces Inngest).
 *
 * A job is a persisted agent_jobs row. With the slicing schema applied
 * (checkpoint/lease/effects columns + agent_job_effects, requested from
 * Lovable — see ~/workspace/ceyo-longtasks-lovable-request.md), a job is a
 * queue of bounded execution slices on the same scheduler: each tick claims
 * the job with a lease, runs one slice (~4 minutes / 15 steps), saves a
 * checkpoint, and the next tick resumes exactly there. Effectful tools are
 * ledgered in agent_job_effects so a resume never repeats an external
 * action; an unknown outcome pauses the job as waiting_user instead of
 * guessing. Defaults: 200 steps total, 6-hour deadline, one active job per
 * user, user cancellation, completion notice by chat message + push + email
 * (voice call only when the user opted in).
 *
 * Until that schema lands, everything degrades fail-soft to the previous
 * behavior: one claimed run (40 steps / 8 minutes), delivered once with the
 * job id as the message id, interrupted work marked failed for review.
 * Nothing here needs a new worker: the signed self-trigger starts the first
 * slice and chains the next, and the scheduled routines endpoint is the
 * backstop that picks up anything queued, expired or waiting on a reply. */
import { runAgentLoop, runAgentLoopSlice, normalizeLoopCheckpoint, type LoopCheckpoint, type LoopEvent, type LoopSliceOutcome } from "./agentLoop.server";
import { needsBrowserLogin } from "./taskOutcome";
import { JOB_SILENCE_LIMIT_MS } from "./jobHealth";
import { schedulerSecret } from "./runtimeCredentials.server";
import { startJobHeartbeat } from "./jobHeartbeat";
import { disabledTools } from "./botSkills";

export const JOB_SLICE_MAX_STEPS = 15;
export const JOB_SLICE_DEADLINE_MS = 4 * 60_000;
export const JOB_BUDGET_STEPS = 200;
export const JOB_DEADLINE_MS = 6 * 3_600_000;
export const JOB_LEASE_MS = 10 * 60_000;
export const JOB_MAX_ATTEMPTS = 3;
const TICK_JOB_LIMIT = 3;
const ACTIVE_STATUSES = ["queued", "running", "waiting_user"];

type Db = any;
type JobRow = Record<string, any>;
/** Checkpoint column payload: loop state plus delivery bookkeeping. */
type StoredCheckpoint = LoopCheckpoint & { transcript?: LoopEvent[]; quotaNotified?: boolean };

async function adminDb(): Promise<Db> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as Db;
}

export async function backgroundReady(): Promise<boolean> {
  return Boolean(await schedulerSecret());
}

/**
 * Whether the slicing schema is live. Probed once per process, fail-soft:
 * a missing column/table (Lovable request not applied yet) means legacy
 * single-run behavior, never a broken tick.
 */
let slicingProbe: Promise<boolean> | null = null;
export function backgroundSlicingReady(db?: Db): Promise<boolean> {
  slicingProbe ??= (async () => {
    try {
      const client = db ?? (await adminDb());
      const cols = await client.from("agent_jobs").select("checkpoint,lease_until,next_run_at").limit(0);
      if (cols.error) return false;
      const effects = await client.from("agent_job_effects").select("id").limit(0);
      return !effects.error;
    } catch {
      return false;
    }
  })();
  return slicingProbe;
}
/** Test seam: forget the cached schema probe. */
export function resetBackgroundSlicingProbe(): void {
  slicingProbe = null;
}

const isArabic = (text: string) => /[\u0600-\u06FF]/.test(text);
const nowIso = () => new Date().toISOString();

async function triggerJob(origin: string | undefined, jobId: string): Promise<void> {
  if (!origin) return;
  const secret = await schedulerSecret().catch(() => null);
  if (!secret) return;
  // Fire the signed trigger; if it is lost, the scheduler tick picks the job up.
  void fetch(`${origin}/api/public/ceyo-jobs`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ jobId }),
  }).catch(() => undefined);
}

/** Chat message + push for a job that paused for the user (once per pause). */
async function notifyWaiting(db: Db, job: JobRow, detail: string): Promise<void> {
  const ar = isArabic(job.goal || "");
  const unknown = detail.startsWith("unknown_effect");
  const text = unknown
    ? ar
      ? "وقفت المهمة اللي شغالة في الخلفية قبل ما أكرر خطوة ممكن تكون حصلت فعلًا. راجع النتيجة، ولو تمام قولي «كمل» أو دوس استئناف وهكمل من نفس النقطة."
      : "I paused your background task before repeating a step that may already have happened. Review the result, then say “continue” or tap resume and I’ll pick up from the same point."
    : detail === "browser"
      ? ar
        ? "المهمة اللي في الخلفية محتاجاك تسجل دخول أو تأكد حاجة في المتصفح. افتح المحادثة وكمل الخطوة، وبعدها قولي «خلصت» وهكمل لوحدي."
        : "Your background task needs you to sign in or confirm something in the browser. Open the chat, finish that step, then tell me “done” and I’ll continue on my own."
      : ar
        ? "المهمة اللي في الخلفية واقفة مستنية ردك أو موافقتك. افتح المحادثة ورد عليا، وهكمل من نفس النقطة."
        : "Your background task is paused waiting for your reply or approval. Open the chat and answer, and I’ll continue from the same point.";
  const { error } = await db.from("messages").insert({
    user_id: job.user_id, conversation_id: job.conversation_id, bot_id: job.bot_id,
    role: "assistant", content: text, metadata: { fromJob: job.id, waiting: detail },
  });
  if (error) console.error("Waiting note could not be saved");
  await db.from("conversations").update({ updated_at: nowIso() }).eq("id", job.conversation_id);
  const { sendPhonePush } = await import("./phonePush.server");
  await sendPhonePush(job.user_id, { kind: "message", id: `${job.id}-waiting`, botName: "Ceyo", text, path: job.bot_id ? "/?chat=" + encodeURIComponent("bot:" + job.bot_id) : "/" }).catch(() => undefined);
}

/** Completion notice: push + email always, voice call only on opt-in. */
async function notifyCompleted(db: Db, job: JobRow, text: string): Promise<void> {
  const { data: bot } = job.bot_id ? await db.from("bots").select("name").eq("id", job.bot_id).maybeSingle() : { data: null };
  const { sendPhonePush } = await import("./phonePush.server");
  await sendPhonePush(job.user_id, { kind: "message", id: job.id, botName: bot?.name || "Ceyo", text, path: job.bot_id ? "/?chat=" + encodeURIComponent("bot:" + job.bot_id) : "/" }).catch(() => undefined);
  try {
    const { data: authUser } = await db.auth.admin.getUserById(job.user_id);
    const email = authUser?.user?.email;
    if (email) {
      const ar = isArabic(job.goal || "");
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      await sendTemplateEmail("task_completed", email, {
        idempotencyKey: `job-${job.id}`,
        templateData: {
          eyebrow: ar ? "المهمة خلصت" : "Task finished",
          title: ar ? "نتيجة مهمتك جاهزة" : "Your task result is ready",
          message: text.slice(0, 600),
          actionLabel: ar ? "شوف النتيجة" : "View result",
        },
      });
    }
  } catch (error) {
    console.error("Task completion email could not be sent", error);
  }
  if (job.notify_call === true) {
    const { error: callError } = await db.from("agent_calls").upsert({ id: job.id, user_id: job.user_id, bot_id: job.bot_id, conversation_id: job.conversation_id, kind: "voice", status: "ringing", reason: `You finished the task the user gave you: "${String(job.goal).slice(0, 200)}". Tell them it's done and summarize the result briefly: ${text.slice(0, 900)}` }, { onConflict: "id", ignoreDuplicates: true });
    if (callError) console.error("Task finished, but its completion call could not be saved");
  }
}

/** Deliver the final answer once and claim the completion notice. */
async function deliverCompleted(db: Db, job: JobRow, text: string, transcript: LoopEvent[]): Promise<boolean> {
  const { error } = await db.from("messages").upsert(
    { id: job.id, user_id: job.user_id, conversation_id: job.conversation_id, bot_id: job.bot_id, role: "assistant", content: text, metadata: { fromJob: job.id, transcript: transcript as never } },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) throw new Error(error.message);
  const { data: claimed, error: stateError } = await db.from("agent_jobs")
    .update({ status: "completed", result: text, error: null, lease_until: null, notified_at: nowIso(), updated_at: nowIso() })
    .eq("id", job.id).eq("status", "running").is("notified_at", null).select("id").maybeSingle();
  if (stateError) throw new Error("Could not save task completion");
  await db.from("conversations").update({ updated_at: nowIso() }).eq("id", job.conversation_id);
  if (claimed) await notifyCompleted(db, job, text);
  return Boolean(claimed);
}

function cappedTranscript(events: LoopEvent[]): LoopEvent[] {
  return events.slice(-150).map((event) => {
    const part = (event as { part?: { result?: unknown } }).part;
    if (part && typeof part.result === "string" && part.result.length > 1_500) {
      return { ...event, part: { ...part, result: part.result.slice(0, 1_500) } } as LoopEvent;
    }
    return event;
  });
}

/** One slice of a claimed job; the job row must already be ours (running). */
async function runJobSlice(db: Db, job: JobRow, origin?: string): Promise<string> {
  const stored = (job.checkpoint && typeof job.checkpoint === "object" ? job.checkpoint : null) as StoredCheckpoint | null;
  const resume = normalizeLoopCheckpoint(stored);
  const budgetSteps = Number.isFinite(job.budget_steps) && job.budget_steps > 0 ? Number(job.budget_steps) : JOB_BUDGET_STEPS;
  const deadlineAt = job.deadline_at ? new Date(job.deadline_at).getTime() : new Date(job.created_at).getTime() + JOB_DEADLINE_MS;
  const stepsUsed = resume?.stepsUsed ?? (Number.isFinite(job.steps_used) ? Number(job.steps_used) : 0);
  const wrapUp = stepsUsed >= budgetSteps || Date.now() >= deadlineAt;
  const sliceSteps = wrapUp ? 2 : Math.max(1, Math.min(JOB_SLICE_MAX_STEPS, budgetSteps - stepsUsed));

  let cursor = job.cursor_at;
  const poll = async () => {
    const { data } = await db.from("messages").select("content,created_at").eq("conversation_id", job.conversation_id).eq("user_id", job.user_id).eq("role", "user").gt("created_at", cursor).order("created_at");
    if (data?.length) cursor = data[data.length - 1].created_at;
    return (data || []).map((m: { content: string }) => m.content);
  };
  let cancelCheckedAt = 0;
  let cancelSeen = false;
  const shouldStop = async (): Promise<"cancel" | null> => {
    if (cancelSeen) return "cancel";
    if (Date.now() - cancelCheckedAt < 5_000) return null;
    cancelCheckedAt = Date.now();
    const { data } = await db.from("agent_jobs").select("cancel_requested_at").eq("id", job.id).maybeSingle();
    if (data?.cancel_requested_at) { cancelSeen = true; return "cancel"; }
    return null;
  };
  const saveCheckpoint = async (checkpoint: LoopCheckpoint, transcript: LoopEvent[], extra: Partial<StoredCheckpoint> = {}): Promise<boolean> => {
    const payload: StoredCheckpoint = { ...checkpoint, transcript: cappedTranscript(transcript), quotaNotified: stored?.quotaNotified, ...extra };
    const { error } = await db.from("agent_jobs").update({
      checkpoint: payload, steps_used: checkpoint.stepsUsed, cursor_at: cursor,
      lease_until: new Date(Date.now() + JOB_LEASE_MS).toISOString(), updated_at: nowIso(),
    }).eq("id", job.id).eq("status", "running");
    if (error) { console.error("Background checkpoint could not be saved"); return false; }
    return true;
  };
  const stopHeartbeat = startJobHeartbeat(async () => {
    const { error } = await db.from("agent_jobs").update({ updated_at: nowIso(), lease_until: new Date(Date.now() + JOB_LEASE_MS).toISOString() }).eq("id", job.id).eq("status", "running");
    if (error) throw new Error("Could not save task heartbeat");
  }, () => console.error("Could not save task heartbeat"));

  const transcript: LoopEvent[] = [...(stored?.transcript ?? [])];
  const signal = AbortSignal.timeout(JOB_SLICE_DEADLINE_MS + 8 * 60_000);
  try {
    const [{ workspaceTools }, { data: bot }, { data: profile }] = await Promise.all([
      import("./workspaceTools.server"),
      job.bot_id ? db.from("bots").select("name,look").eq("id", job.bot_id).maybeSingle() : Promise.resolve({ data: null }),
      db.from("profiles").select("primary_bot_id").eq("id", job.user_id).maybeSingle(),
    ]);
    const emit = (event: LoopEvent) => { if (event.type !== "agent.reasoning") transcript.push(event); };
    const tools = workspaceTools({
      db, userId: job.user_id, botId: job.bot_id, conversationId: job.conversation_id,
      primary: Boolean(job.bot_id) && profile?.primary_bot_id === job.bot_id,
      emit, signal, poll, origin,
    });
    // Nested loops break slice accounting; auth.uid() RPCs cannot run under
    // the service-role client. Everything else matches interactive chat.
    const disabled = new Set<string>([...(disabledTools(bot?.look) ?? []), "delegate_to_bot", "message_person", "create_team", "create_bot_group"]);
    const outcome = await runAgentLoopSlice(
      job.system_prompt + "\nYou are completing a background task the user asked for. It runs in parts and your progress is saved between parts, so keep working until the goal is delivered; use update_plan for multi-part work. Only perform account actions explicitly authorized in the user's goal. If sign-in, approval or the user's answer is required, the task pauses and the user is notified — never claim completion instead. Export produced files before finishing.",
      [{ role: "user", content: job.goal }],
      emit, signal, poll,
      {
        usageOwner: job.user_id, botId: job.bot_id, conversationId: job.conversation_id,
        disabledTools: disabled, chatModel: true, extras: tools, planDb: db,
        deadlineMs: JOB_SLICE_DEADLINE_MS + 8 * 60_000,
        slice: {
          maxSteps: sliceSteps,
          deadlineMs: JOB_SLICE_DEADLINE_MS,
          resume,
          wrapUp,
          resumeNote: wrapUp
            ? "This background task reached its step/time budget. Deliver the final answer now with everything you have, clearly marking anything unfinished. Do not start new work."
            : `Background task progress: ${stepsUsed} of up to ${budgetSteps} steps used. Continue from where you stopped; never repeat an action that already succeeded.`,
          onCheckpoint: async (checkpoint) => { await saveCheckpoint(checkpoint, transcript); },
          shouldStop,
          effects: {
            check: async (fingerprint) => {
              const { data } = await db.from("agent_job_effects").select("status,result").eq("job_id", job.id).eq("fingerprint", fingerprint).maybeSingle();
              if (!data) return null;
              if (data.status === "done") return { status: "done", result: String(data.result ?? "") };
              // The user reviewed this unknown outcome and resumed: never
              // repeat it blind, but let the task verify state and move on.
              if (data.status === "acknowledged") return { status: "done", result: "[The user reviewed this step: it may already have happened. Verify the current state yourself before repeating anything.]" };
              return { status: "unknown" };
            },
            start: async (fingerprint, toolName) => {
              await db.from("agent_job_effects").insert({ job_id: job.id, fingerprint, tool_name: toolName, status: "started" });
            },
            done: async (fingerprint, result) => {
              await db.from("agent_job_effects").update({ status: "done", result, updated_at: nowIso() }).eq("job_id", job.id).eq("fingerprint", fingerprint);
            },
          },
        },
      },
    );

    if (outcome.done) {
      const text = outcome.text.trim();
      if (!text) throw new Error("No completed answer");
      await deliverCompleted(db, job, text, cappedTranscript(transcript));
      return "completed";
    }
    const paused = outcome as Extract<LoopSliceOutcome, { done: false }>;

    const saved = await saveCheckpoint(paused.checkpoint, transcript,
      paused.reason === "quota" ? { quotaNotified: true } : {});
    if (paused.reason === "cancelled") {
      await db.from("agent_jobs").update({ status: "cancelled", lease_until: null, updated_at: nowIso() }).eq("id", job.id).eq("status", "running");
      return "cancelled";
    }
    if (paused.reason === "waiting_user") {
      const { data: moved } = await db.from("agent_jobs")
        .update({ status: "waiting_user", error: `waiting:${paused.detail || "user"}`, lease_until: null, updated_at: nowIso() })
        .eq("id", job.id).eq("status", "running").select("id").maybeSingle();
      if (moved) await notifyWaiting(db, job, paused.detail || "user");
      return "waiting_user";
    }
    if (paused.reason === "quota") {
      const tomorrow = new Date(); tomorrow.setUTCHours(24, 5, 0, 0);
      await db.from("agent_jobs").update({ status: "queued", next_run_at: tomorrow.toISOString(), lease_until: null, updated_at: nowIso() }).eq("id", job.id).eq("status", "running");
      if (!stored?.quotaNotified) {
        const ar = isArabic(job.goal || "");
        const text = ar
          ? "المهمة اللي في الخلفية وصلت لحد استخدام النهارده، فهتقف وتكمل لوحدها بكرة من نفس النقطة."
          : "Your background task reached today's usage limit, so it will pause and continue on its own tomorrow from the same point.";
        await db.from("messages").insert({ user_id: job.user_id, conversation_id: job.conversation_id, bot_id: job.bot_id, role: "assistant", content: text, metadata: { fromJob: job.id, waiting: "quota" } });
      }
      return "quota_paused";
    }
    // Plain slice boundary. A wrap-up slice that still did not finish
    // delivers what it has instead of slicing forever.
    if (wrapUp) {
      const partial = paused.checkpoint.answer.trim();
      const ar = isArabic(job.goal || "");
      const text = partial || (ar
        ? "المهمة دي وصلت لحد الخطوات/الوقت قبل ما تخلص، ومفيش نتيجة جاهزة لسه. ابعتلي «كمل» وهكملها هنا قدامك."
        : "This task reached its step/time budget before finishing and has no finished result yet. Send “continue” and I’ll finish it right here.");
      await deliverCompleted(db, job, text, cappedTranscript(transcript));
      return "completed_partial";
    }
    await db.from("agent_jobs").update({ status: "queued", next_run_at: nowIso(), lease_until: null, updated_at: nowIso() }).eq("id", job.id).eq("status", "running");
    // Chain the next slice immediately when progress is safely checkpointed;
    // the scheduler tick remains the backstop if this trigger is lost.
    if (saved) await triggerJob(origin, job.id);
    return "slice_done";
  } catch (error) {
    const attempts = (Number.isFinite(job.attempts) ? Number(job.attempts) : 0) + 1;
    const { count: unknownEffects } = await db.from("agent_job_effects")
      .select("id", { count: "exact", head: true }).eq("job_id", job.id).eq("status", "started");
    if (!unknownEffects && attempts <= JOB_MAX_ATTEMPTS) {
      const backoffMs = Math.min(30, 2 ** attempts) * 60_000;
      await db.from("agent_jobs").update({
        status: "queued", attempts, next_run_at: new Date(Date.now() + backoffMs).toISOString(),
        lease_until: null, error: "Task interrupted; retrying automatically.", updated_at: nowIso(),
      }).eq("id", job.id).eq("status", "running");
      return "retry_queued";
    }
    const { data: moved } = await db.from("agent_jobs").update({
      status: "waiting_user", attempts, error: "waiting:unknown_effect", lease_until: null, updated_at: nowIso(),
    }).eq("id", job.id).eq("status", "running").select("id").maybeSingle();
    if (moved) await notifyWaiting(db, job, "unknown_effect");
    console.error("Background slice failed", error);
    return "waiting_user";
  } finally {
    await stopHeartbeat();
  }
}

/** Claim one due job (queued, due, not cancelled) and run its next slice. */
async function runSlicedJob(db: Db, jobId: string, origin?: string): Promise<string> {
  const now = nowIso();
  const { data: job, error } = await db.from("agent_jobs")
    .update({ status: "running", lease_until: new Date(Date.now() + JOB_LEASE_MS).toISOString(), updated_at: now })
    .eq("id", jobId).eq("status", "queued").is("cancel_requested_at", null)
    .or(`next_run_at.is.null,next_run_at.lte.${now}`)
    .select("*").maybeSingle();
  if (error) throw new Error("Could not claim background task");
  if (!job) return "skipped";
  if (!job.deadline_at) {
    job.deadline_at = new Date(new Date(job.created_at).getTime() + JOB_DEADLINE_MS).toISOString();
    await db.from("agent_jobs").update({ deadline_at: job.deadline_at }).eq("id", job.id);
  }
  return runJobSlice(db, job, origin);
}

/** Legacy single run, used until the slicing schema is applied. */
async function runJobLegacy(db: Db, jobId: string): Promise<string> {
  const { data: job, error: claimError } = await db
    .from("agent_jobs")
    .update({ status: "running" })
    .eq("id", jobId)
    .eq("status", "queued")
    .select("*")
    .maybeSingle();
  if (claimError) throw new Error("Could not claim background task");
  if (!job) return "skipped";
  let cursor = job.cursor_at;
  const poll = async () => {
    const { data } = await db.from("messages").select("content,created_at").eq("conversation_id", job.conversation_id).eq("user_id", job.user_id).eq("role", "user").gt("created_at", cursor).order("created_at");
    if (data?.length) cursor = data[data.length - 1].created_at;
    return (data || []).map((m: { content: string }) => m.content);
  };
  const stopHeartbeat = startJobHeartbeat(async () => {
    const { error } = await db.from("agent_jobs").update({ updated_at: nowIso() }).eq("id", job.id).eq("status", "running");
    if (error) throw new Error("Could not save task heartbeat");
  }, () => console.error("Could not save task heartbeat"));
  try {
    const transcript: LoopEvent[] = [];
    const text = await runAgentLoop(
      job.system_prompt + "\nComplete this background task and export produced files. Only perform account actions explicitly authorized in the user's goal. If login is required, hand off and stop. No workspace or integration API actions are available; do not claim them.",
      [{ role: "user", content: job.goal }], (event) => { if (event.type !== "agent.reasoning") transcript.push(event); }, AbortSignal.timeout(8 * 60000), poll, { usageOwner: job.user_id, botId: job.bot_id, maxSteps: 40 },
    );
    const waiting = needsBrowserLogin(transcript);
    if (!text.trim() && !waiting) throw new Error("No completed answer");
    const { error } = await db.from("messages").upsert(
      { id: job.id, user_id: job.user_id, conversation_id: job.conversation_id, bot_id: job.bot_id, role: "assistant", content: text, metadata: { fromJob: job.id, transcript: transcript as never } },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw new Error(error.message);
    const { error: stateError } = await db.from("agent_jobs").update({ status: waiting ? "failed" : "completed", result: text, error: waiting ? "Sign-in required; send the task again after login" : null }).eq("id", job.id).eq("status", "running");
    if (stateError) throw new Error("Could not save task completion");
    await db.from("conversations").update({ updated_at: nowIso() }).eq("id", job.conversation_id);
    if (waiting) return "login_required";
    // Reach the phone even when the app is closed; the in-app watcher covers open sessions.
    const { data: bot } = job.bot_id ? await db.from("bots").select("name").eq("id", job.bot_id).maybeSingle() : { data: null };
    const { sendPhonePush } = await import("./phonePush.server");
    await sendPhonePush(job.user_id, { kind: "message", id: job.id, botName: bot?.name || "Ceyo", text, path: job.bot_id ? "/?chat=" + encodeURIComponent("bot:" + job.bot_id) : "/" });
    // Ring the user the moment the task is done; the bot opens the call with the result.
    const { error: callError } = await db.from("agent_calls").upsert({ id: job.id, user_id: job.user_id, bot_id: job.bot_id, conversation_id: job.conversation_id, kind: "voice", status: "ringing", reason: `You finished the task the user gave you: "${job.goal.slice(0, 200)}". Tell them it's done and summarize the result briefly: ${text.slice(0, 900)}` }, { onConflict: "id", ignoreDuplicates: true });
    if (callError) console.error("Task finished, but its completion call could not be saved");
    return "completed";
  } catch (e) {
    const { error: failureError } = await db.from("agent_jobs").update({ status: "failed", error: "Task stopped. Review its result before trying again." }).eq("id", job.id).eq("status", "running");
    if (failureError) console.error("Could not save background failure");
    throw e;
  } finally {
    await stopHeartbeat();
  }
}

export async function runJob(jobId: string, origin?: string): Promise<string> {
  if (!/^[a-f0-9-]{36}$/i.test(jobId)) throw new Error("Invalid job");
  const db = await adminDb();
  return (await backgroundSlicingReady(db)) ? runSlicedJob(db, jobId, origin) : runJobLegacy(db, jobId);
}

/**
 * Scheduler tick for background jobs: recover expired leases (resume from
 * checkpoint; unknown effects pause for the user), honour cancellations,
 * resume waiting jobs the user replied to, then run one slice each for up
 * to TICK_JOB_LIMIT due jobs (one per user) concurrently.
 */
export async function runDueJobs(origin?: string): Promise<{ id: string; status: string }[]> {
  const db = await adminDb();
  if (!(await backgroundSlicingReady(db))) {
    // Never blindly replay abandoned work: an external side effect may have happened.
    const expired = new Date(Date.now() - JOB_SILENCE_LIMIT_MS).toISOString();
    const { error: recoveryError } = await db.from("agent_jobs").update({ status: "failed", error: "Task interrupted. Review any delivered result before starting it again." }).eq("status", "running").lt("updated_at", expired);
    if (recoveryError) throw new Error("Could not recover interrupted tasks");
    const before = new Date(Date.now() - 60_000).toISOString();
    const { data, error: queueError } = await db.from("agent_jobs").select("id").eq("status", "queued").lt("created_at", before).order("created_at").limit(3);
    if (queueError) throw new Error("Could not read queued tasks");
    const out: { id: string; status: string }[] = [];
    for (const j of data || []) {
      try { out.push({ id: j.id, status: await runJobLegacy(db, j.id) }); } catch { out.push({ id: j.id, status: "failed" }); }
    }
    return out;
  }

  const now = nowIso();
  // Cancelled while queued/waiting: close without running.
  await db.from("agent_jobs").update({ status: "cancelled", lease_until: null, updated_at: now })
    .in("status", ["queued", "waiting_user"]).not("cancel_requested_at", "is", null);
  // Expired leases: the slice worker died. Resume from checkpoint unless an
  // effect outcome is unknown — then pause for the user instead of repeating.
  const { data: expiredJobs } = await db.from("agent_jobs").select("*")
    .eq("status", "running").lt("lease_until", now).limit(10);
  for (const job of expiredJobs || []) {
    const { count: unknownEffects } = await db.from("agent_job_effects")
      .select("id", { count: "exact", head: true }).eq("job_id", job.id).eq("status", "started");
    if (unknownEffects) {
      const { data: moved } = await db.from("agent_jobs")
        .update({ status: "waiting_user", error: "waiting:unknown_effect", lease_until: null, updated_at: now })
        .eq("id", job.id).eq("status", "running").select("id").maybeSingle();
      if (moved) await notifyWaiting(db, job, "unknown_effect");
    } else {
      await db.from("agent_jobs")
        .update({ status: "queued", next_run_at: now, lease_until: null, updated_at: now })
        .eq("id", job.id).eq("status", "running");
    }
  }
  // Waiting jobs resume when the user replied in the chat (sign-in done,
  // approval given, question answered) — except unknown-effect pauses,
  // which need the explicit resume action that acknowledges the ledger.
  const { data: waitingJobs } = await db.from("agent_jobs").select("id,conversation_id,user_id,cursor_at,error")
    .eq("status", "waiting_user").is("cancel_requested_at", null).limit(10);
  for (const job of waitingJobs || []) {
    if (String(job.error || "").includes("unknown_effect")) continue;
    const { data: replies } = await db.from("messages").select("id")
      .eq("conversation_id", job.conversation_id).eq("user_id", job.user_id).eq("role", "user")
      .gt("created_at", job.cursor_at).limit(1);
    if (replies?.length) {
      await db.from("agent_jobs").update({ status: "queued", next_run_at: now, error: null, updated_at: now })
        .eq("id", job.id).eq("status", "waiting_user");
    }
  }
  const { data: due, error: queueError } = await db.from("agent_jobs").select("id,user_id")
    .eq("status", "queued").is("cancel_requested_at", null)
    .or(`next_run_at.is.null,next_run_at.lte.${now}`)
    .order("created_at").limit(12);
  if (queueError) throw new Error("Could not read queued tasks");
  const seenUsers = new Set<string>();
  const picked: string[] = [];
  for (const job of due || []) {
    if (seenUsers.has(job.user_id)) continue;
    seenUsers.add(job.user_id);
    picked.push(job.id);
    if (picked.length >= TICK_JOB_LIMIT) break;
  }
  const settled = await Promise.allSettled(picked.map((id) => runSlicedJob(db, id, origin)));
  return picked.map((id, i) => ({ id, status: settled[i].status === "fulfilled" ? settled[i].value : "failed" }));
}

/** Back-compat name used by the scheduler route. */
export const runStaleJobs = runDueJobs;

export interface StartBackgroundTaskResult { jobId: string; existing: boolean; slicing: boolean }

export async function startLongTask(payload: { origin: string; system: string; goal: string; userId: string; conversationId: string; botId: string | null; cursorAt: string; notifyCall?: boolean }): Promise<StartBackgroundTaskResult> {
  const secret = await schedulerSecret();
  if (!secret) throw new Error("Background jobs are not configured");
  const db = await adminDb();
  const { data: conv } = await db.from("conversations").select("id").eq("id", payload.conversationId).eq("user_id", payload.userId).maybeSingle();
  if (!conv) throw new Error("Conversation not found");
  const slicing = await backgroundSlicingReady(db);
  if (slicing) {
    // One active background job per user: a second ask joins the first.
    const { data: active } = await db.from("agent_jobs").select("id")
      .eq("user_id", payload.userId).in("status", ACTIVE_STATUSES)
      .order("created_at").limit(1).maybeSingle();
    if (active) return { jobId: active.id, existing: true, slicing };
  }
  const row: Record<string, unknown> = { user_id: payload.userId, conversation_id: payload.conversationId, bot_id: payload.botId, goal: payload.goal, system_prompt: payload.system, cursor_at: payload.cursorAt };
  if (slicing) {
    row.budget_steps = JOB_BUDGET_STEPS;
    row.deadline_at = new Date(Date.now() + JOB_DEADLINE_MS).toISOString();
    row.next_run_at = nowIso();
    row.notify_call = payload.notifyCall === true;
  }
  const { data: job, error } = await db.from("agent_jobs").insert(row).select("id").single();
  if (error || !job) throw new Error("Could not save job");
  await triggerJob(payload.origin, job.id);
  return { jobId: job.id, existing: false, slicing };
}

/** User cancellation: queued/waiting jobs close now; a running slice stops at its next boundary. */
export async function cancelBackgroundJob(jobId: string, userId: string): Promise<{ status: string }> {
  const db = await adminDb();
  const { data: job } = await db.from("agent_jobs").select("id,status").eq("id", jobId).eq("user_id", userId).maybeSingle();
  if (!job) throw new Error("Not found");
  if (!ACTIVE_STATUSES.includes(job.status)) return { status: job.status };
  if (await backgroundSlicingReady(db)) {
    const patch: Record<string, unknown> = { cancel_requested_at: nowIso(), updated_at: nowIso() };
    if (job.status !== "running") { patch.status = "cancelled"; patch.lease_until = null; }
    await db.from("agent_jobs").update(patch).eq("id", jobId).eq("user_id", userId);
    return { status: job.status === "running" ? "cancelling" : "cancelled" };
  }
  await db.from("agent_jobs").update({ status: "cancelled" }).eq("id", jobId).eq("user_id", userId).in("status", ACTIVE_STATUSES);
  return { status: "cancelled" };
}

/**
 * Explicit resume after a waiting_user pause. Acknowledges unknown-effect
 * ledger rows: the user reviewed the outcome, so the model is told through
 * its transcript not to repeat blindly and the job continues.
 */
export async function resumeBackgroundJob(jobId: string, userId: string, origin?: string): Promise<{ status: string }> {
  const db = await adminDb();
  const { data: job } = await db.from("agent_jobs").select("id,status").eq("id", jobId).eq("user_id", userId).maybeSingle();
  if (!job) throw new Error("Not found");
  if (job.status !== "waiting_user" || !(await backgroundSlicingReady(db))) return { status: job.status };
  await db.from("agent_job_effects").update({ status: "acknowledged", updated_at: nowIso() })
    .eq("job_id", jobId).eq("status", "started");
  const { data: moved } = await db.from("agent_jobs")
    .update({ status: "queued", next_run_at: nowIso(), error: null, cancel_requested_at: null, updated_at: nowIso() })
    .eq("id", jobId).eq("user_id", userId).eq("status", "waiting_user").select("id").maybeSingle();
  if (moved) await triggerJob(origin, jobId);
  return { status: moved ? "queued" : job.status };
}
