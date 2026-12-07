/** @doc Browser client for /api/agent/* — the only way the UI talks to the AgentSky agent. */
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { redactSecrets } from "@/lib/secrets";
import { assignAgentVoices, type AgentVoiceSettings, type RecordingOrigin } from "@/lib/audio/agentVoice";
import type { Voice } from "@/lib/audio/voiceSchema";
import { readEventStream } from "./readEventStream";
import { isInternalMessage } from "./internalMessages";
import { newestTimelineIds } from "./botTimeline";
import { readSetting } from "@/pages/ceyo/settingsStorage";

export type AgentColor = "aurora" | "ocean" | "ember" | "mint" | "sun" | "rose" | "mono";

export type AgentInfo = {
  id: string;
  name: string;
  description: string;
  color: AgentColor;
  prompt: string;
  isDefault: boolean;
  isTemplate?: boolean;
  mediaOnly?: boolean;
  createdAt: string;
  voiceSettings?: AgentVoiceSettings;
};

export type MediaModelInfo = {
  id: string;
  kind: "image" | "video";
  label: string;
  tier: "free" | "pro";
  locked: boolean;
};

export type SessionInfo = {
  id: string;
  agentId: string;
  title: string;
  status: string;
  createdAt: string;
};

export type AgentRequest = {
  id: string;
  session_id: string;
  kind: "question" | "approval" | "connect_app";
  subject: string | null;
  question: string;
  options: { id: string; label: string; description?: string }[];
  allow_free_text: boolean;
};

export class AgentApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const db = supabase as any;
const COLORS: AgentColor[] = ["aurora", "ocean", "ember", "mint", "sun", "rose", "mono"];

async function uid(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new AgentApiError(401, "unauthorized", "Sign in required");
  return id;
}
function fail(error: any): never {
  throw new AgentApiError(500, error?.code || "error", error?.message || "Request failed");
}
function toAgent(b: any, primary: string | null): AgentInfo {
  const color = COLORS.includes(b.look?.color) ? b.look.color : "aurora";
  return { id: b.id, name: b.name, description: b.description || "", color, prompt: b.instructions || "", isDefault: b.id === primary, createdAt: b.created_at, voiceSettings: b.look?.voiceSettings };
}
const toSession = (c: any): SessionInfo => ({ id: c.id, agentId: c.bot_id || "", title: c.title || "Ceyo", status: running.has(c.id) ? "running" : "idle", createdAt: c.created_at });

/* Live replies: one in-flight request per conversation, with buffered events for late subscribers. */
type Live = { ctl: AbortController; events: RawEvent[]; subs: Set<(e: RawEvent) => void> };
const running = new Map<string, Live>();

/** The server keeps working after the connection drops (app closed, phone locked):
 *  wait for the saved answer instead of reporting a failure. */
async function waitForSavedReply(sessionId: string, signal: AbortSignal): Promise<boolean> {
  const since = new Date(Date.now() - 5000).toISOString();
  for (let i = 0; i < 200 && !signal.aborted; i++) {
    await new Promise((r) => setTimeout(r, i < 10 ? 2000 : 4000));
    const { data } = await db.from("messages").select("id").eq("conversation_id", sessionId).eq("role", "assistant").gt("created_at", since).neq("content", "").limit(1).maybeSingle();
    if (data) return true;
  }
  return false;
}

const newLive = (): Live => ({ ctl: new AbortController(), events: [], subs: new Set() });
/** A saved reply older than this without a server heartbeat was cut off. */
const STALE_REPLY_MS = 45000;
const isFreshProgress = (meta: any) => meta?.in_progress === true && Date.now() - Date.parse(String(meta?.heartbeat || 0)) < STALE_REPLY_MS;

/** Follows a reply the server is still writing (after a reload or reopening the app). */
function watchSavedReply(sessionId: string, messageId: string) {
  const live = newLive();
  running.set(sessionId, live);
  const pushed = new Set<string>();
  const push = (e: RawEvent) => { live.events.push(e); live.subs.forEach((f) => f(e)); };
  void (async () => {
    let stale = false;
    try {
      while (!live.ctl.signal.aborted) {
        const { data } = await db.from("messages").select("metadata").eq("id", messageId).maybeSingle();
        const meta = (data as any)?.metadata;
        for (const e of (Array.isArray(meta?.transcript) ? meta.transcript : []) as RawEvent[]) {
          if (e?.id && !pushed.has(e.id)) { pushed.add(e.id); push(e); }
        }
        if (!data || meta?.in_progress !== true) break;
        if (!isFreshProgress(meta)) { stale = true; break; }
        await new Promise((r) => setTimeout(r, 2000));
      }
    } catch { /* the history reload shows whatever was saved */ }
    if (running.get(sessionId) === live) running.delete(sessionId);
    if (stale && (await reclaimStaleReply(sessionId, messageId, [...pushed].length ? live.events.filter((e) => e.type !== "session.status_running") : []).catch(() => false))) {
      push({ id: crypto.randomUUID(), type: "session.status_idle", stop_reason: { type: "end_turn" } });
      const claim = newLive();
      running.set(sessionId, claim);
      void startReply(sessionId, claim).catch(() => {});
      return;
    }
    if (stale) push({ id: messageId + "-cut", type: "agent.message", parts: [{ type: "text", text: "The reply was interrupted. Send your message again and I'll continue.", stream_id: messageId + "-cut" }] });
    push({ id: crypto.randomUUID(), type: "session.status_idle", stop_reason: { type: stale ? "interrupted" : "end_turn" } });
  })();
}

const conversationIdOf = (m: any): string => String(m?.conversation_id || "");
function resumeKey(messageId: string) { return "ceyo-resumed:" + messageId; }

/** A reply cut off by a stopped worker is picked up once, automatically: the dead row is closed and a fresh reply starts from the saved chat. */
const AUTO_RESUME_MAX_AGE_MS = 10 * 60000;
async function reclaimStaleReply(sessionId: string, messageId: string, transcript: RawEvent[], createdAt?: string): Promise<boolean> {
  if (createdAt && Date.now() - Date.parse(createdAt) > AUTO_RESUME_MAX_AGE_MS) return false;
  try { if (sessionStorage.getItem(resumeKey(messageId)) === "1") return false; sessionStorage.setItem(resumeKey(messageId), "1"); } catch { /* storage unavailable: try anyway, the update below is the real guard */ }
  // Only one tab/device wins this update; the others see the closed row.
  const { data, error } = await db.from("messages").update({ metadata: { incomplete: true, interrupted: true, transcript } as never }).eq("id", messageId).contains("metadata", { in_progress: true }).select("id");
  if (error || !data?.length) return false;
  const { data: recent } = await db.from("messages").select("id,role,metadata").eq("conversation_id", sessionId).neq("id", messageId).order("created_at", { ascending: false }).limit(6);
  const rows = (recent ?? []) as { id: string; role: string; metadata: any }[];
  // Resume after the user's message, or after earlier cut-off attempts at it (at most 3 in a row).
  const lastUser = rows.findIndex((r) => r.role === "user");
  if (lastUser < 0) return false;
  const attempts = rows.slice(0, lastUser);
  return attempts.length < 3 && attempts.every((r) => r.role === "assistant" && r.metadata?.interrupted === true);
}

async function startReply(sessionId: string, claimed?: Live) {
  const live: Live = claimed ?? newLive();
  if (running.get(sessionId) !== live) {
    running.get(sessionId)?.ctl.abort();
    running.set(sessionId, live);
  }
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    if (running.get(sessionId) === live) running.delete(sessionId);
    throw new AgentApiError(401, "unauthorized", "Sign in required");
  }
  let failed = false;
  const push = (e: RawEvent) => { if (e.type === "session.error") failed = true; live.events.push(e); live.subs.forEach((f) => f(e)); };
  void (async () => {
    try {
      const res = await fetch("/api/ceyo-chat", {
        method: "POST",
        signal: live.ctl.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ conversationId: sessionId, timeZone: (() => { try { return readSetting("ceyo_timezone") || Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; } })() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(typeof body?.error === "string" ? body.error : `Reply failed (${res.status})`);
      }
      if (!res.body) throw new Error("The agent returned no response stream.");
      await readEventStream(res.body, (e) => { push(e); });
    } catch (e: any) {
      if (live.ctl.signal.aborted) push({ id: crypto.randomUUID(), type: "session.status_idle", stop_reason: { type: "interrupted" } });
      else if (await waitForSavedReply(sessionId, live.ctl.signal)) push({ id: crypto.randomUUID(), type: "session.status_idle", stop_reason: { type: "end_turn" } });
      else push({ id: crypto.randomUUID(), type: "session.error", message: /^(fetch failed|failed to fetch|network|load failed)/i.test(String(e?.message)) ? "The connection dropped for a moment. Send it again and I'll pick up where I left off." : "Something went wrong. Please send it again." } as RawEvent);
    } finally {
      if (running.get(sessionId) === live) running.delete(sessionId);
    }
    // A message sent in the last moment of a run may have missed it: answer it now.
    if (!failed && !live.ctl.signal.aborted && !running.has(sessionId)) {
      const { data: last } = await db.from("messages").select("role").eq("conversation_id", sessionId).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (last?.role === "user") void startReply(sessionId);
    }
  })();
}

async function addUserMessage(sessionId: string, text: string, images: string[] = [], messageId: string = crypto.randomUUID(), origin: RecordingOrigin = {}, internal = false) {
  // Claim the reply slot synchronously: two quick sends must not both start (and abort) a reply.
  const live = running.get(sessionId);
  const claimed = live ? null : newLive();
  if (claimed) running.set(sessionId, claimed);
  let data: { id: string; created_at: string };
  let safeText = text;
  try {
    const user = await uid();
    // Secrets must never be persisted: strip passwords, keys, OTPs and card
    // numbers from the message before it reaches Supabase (and the model).
    const scanned = redactSecrets(text);
    safeText = scanned.text;
    if (scanned.redacted) {
      try {
        toast.warning(
          "That message looked like it contained a password, code or card number, so the secret part was removed before saving. Never share secrets in chat — use the Vault for sign-ins instead.",
        );
      } catch {
        /* ignore */
      }
    }
    const res = await db.from("messages").insert({ id: messageId, conversation_id: sessionId, user_id: user, role: "user", content: safeText, metadata: { images, ...origin, ...(internal ? { internal: true } : {}), ...(live ? { queued: true } : {}), ...(scanned.redacted ? { secret_redacted: true } : {}) } }).select("id, created_at").single();
    if (res.error) fail(res.error);
    data = res.data;
  } catch (error) {
    if (claimed && running.get(sessionId) === claimed) running.delete(sessionId);
    throw error;
  }
  const e: RawEvent = { id: data.id, type: "user.message", internal, ...origin, at: data.created_at, content: [{ type: "text", text: safeText }, ...images.map((url) => ({ type: "image", source: { type: "url", url } }))] };
  if (live) {
    // The bot is still working: this message is queued and answered right after the current reply.
    live.events.push(e);
    live.subs.forEach((f) => f(e));
    return e;
  }
  await startReply(sessionId, claimed!);
  return e;
}

/* Background jobs: check unfinished ones and tell open chats when a result lands. */
const changeSubs = new Set<(sessionId: string) => void>();
let jobTimer: ReturnType<typeof setInterval> | undefined;
const deliveredJobs = new Set<string>();
export function onSessionChanged(fn: (sessionId: string) => void) {
  changeSubs.add(fn);
  if (!jobTimer && typeof window !== "undefined") {
    void checkBackgroundJobs();
    jobTimer = setInterval(() => void checkBackgroundJobs(), 10000);
  }
  return () => {
    changeSubs.delete(fn);
    if (!changeSubs.size && jobTimer) { clearInterval(jobTimer); jobTimer = undefined; }
  };
}
let polling = false;
async function checkBackgroundJobs() {
  if (polling || !changeSubs.size || document.visibilityState !== "visible") return;
  polling = true;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return;
    const { data: rows } = await db.from("agent_jobs").select("id,status,conversation_id").order("created_at", { ascending: false }).limit(20);
    for (const r of rows ?? []) {
      if (deliveredJobs.has(r.id)) continue;
      if (["completed", "failed", "cancelled"].includes(r.status)) {
        deliveredJobs.add(r.id);
        changeSubs.forEach((f) => f(r.conversation_id));
        continue;
      }
      const res = await fetch("/api/ceyo-task", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ jobId: r.id }) });
      if (!res.ok) continue;
      const j = await res.json().catch(() => ({}));
      if (j?.done && j.conversationId) { deliveredJobs.add(r.id); changeSubs.forEach((f) => f(j.conversationId)); }
    }
    await checkPhoneCalls(token);
  } catch { /* try again next tick */ } finally { polling = false; }
}

/* Phone calls: active outbound calls are checked every tick, incoming calls on agent numbers every minute. */
let lastInboundSync = 0;
async function checkPhoneCalls(token: string) {
  const [{ data: active }, { data: lines }] = await Promise.all([
    db.from("phone_calls").select("id").in("status", ["dialing", "in_progress"]).limit(1),
    db.from("phone_numbers").select("id").limit(1),
  ]);
  const inboundDue = Boolean(lines?.length) && Date.now() - lastInboundSync > 60_000;
  if (!active?.length && !inboundDue) return;
  if (inboundDue) lastInboundSync = Date.now();
  const res = await fetch("/api/phone", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: "sync" }) });
  if (!res.ok) return;
  const j = await res.json().catch(() => ({}));
  for (const id of (j?.changed ?? []) as string[]) changeSubs.forEach((f) => f(id));
}

const agentInput = (a: { name: string; description: string; prompt: string; color: AgentColor; voiceSettings?: AgentVoiceSettings }) => ({ name: a.name, description: a.description, instructions: a.prompt, look: { color: a.color, ...(a.voiceSettings ? { voiceSettings: a.voiceSettings } : {}) } });

export const agentApi = {
  ensureVoiceAssignments: async (voices: Voice[]) => {
    const user = await uid();
    const { data: bots, error } = await db.from("bots").select("id,look").eq("owner_id", user).order("created_at");
    if (error) fail(error);
    const existing: Record<string, string> = {};
    for (const bot of bots || []) {
      const settings = bot.look?.voiceSettings;
      const saved = settings?.autoVoiceId || (voices.some((v) => v.id === settings?.voice) ? settings.voice : "");
      if (saved) existing[bot.id] = saved;
    }
    const assignments = assignAgentVoices(voices, (bots || []).map((b: any) => b.id), existing);
    for (const bot of bots || []) {
      if (existing[bot.id] || !assignments[bot.id]) continue;
      const { error: saveError } = await db.from("bots").update({ look: { ...bot.look, voiceSettings: { voice: "Not set", language: "Auto", speed: 1, ...bot.look?.voiceSettings, autoVoiceId: assignments[bot.id] } } }).eq("id", bot.id).eq("owner_id", user);
      if (saveError) fail(saveError);
    }
    return assignments;
  },
  bootstrap: async () => {
    const user = await uid();
    const [{ data: bots, error }, { data: prof }] = await Promise.all([
      db.from("bots").select("*").eq("owner_id", user).order("created_at"),
      db.from("profiles").select("primary_bot_id").eq("id", user).maybeSingle(),
    ]);
    if (error) fail(error);
    const primary = prof?.primary_bot_id ?? null;
    return { agents: (bots ?? []).map((b: any) => toAgent(b, primary)), tier: "free" as const, models: [] as MediaModelInfo[] };
  },
  groups: async () => {
    const user = await uid();
    const { data, error } = await db.from("bot_groups").select("*,bot_group_members(bot_id,position)").eq("owner_id", user).order("created_at");
    if (error) fail(error);
    return (data ?? []).filter((g: any) => g.coordinator_id).map((g: any) => ({ id: g.id, name: g.name, coordinatorId: g.coordinator_id, category: g.category, createdAt: g.created_at, memberIds: (g.bot_group_members || []).sort((a: any, b: any) => a.position - b.position).map((m: any) => m.bot_id) }));
  },
  saveGroup: async (g: { id?: string; name: string; coordinatorId: string; memberIds: string[]; category: string }) => {
    const { data, error } = await db.rpc("save_bot_group", { p_name: g.name, p_coordinator: g.coordinatorId, p_members: g.memberIds, p_category: g.category, p_id: g.id?.startsWith("group-") ? null : g.id || null });
    if (error) fail(error);
    return { ...g, id: data.id, createdAt: data.created_at };
  },
  createAgent: async (a: { name: string; description: string; prompt: string; color: AgentColor; voiceSettings?: AgentVoiceSettings }) => {
    const user = await uid();
    // Free plan includes one bot; paid plans can add more. (The server tools enforce
    // the same rule; this is the direct UI path, which bypasses the agent loop.)
    const [{ getActiveSubscriptionPlan }, { FREE_BOT_LIMIT }] = await Promise.all([import("@/lib/effectivePlan"), import("@/lib/ceyo/usage")]);
    const plan = await getActiveSubscriptionPlan(user);
    if (!plan?.isPaid) {
      const { count, error: countError } = await db.from("bots").select("id", { count: "exact", head: true }).eq("owner_id", user);
      if (countError) fail(countError);
      if ((count ?? 0) >= FREE_BOT_LIMIT) throw new AgentApiError(400, "bot_limit", "The free plan includes one bot. Subscribe to add more bots.");
    }
    const { data, error } = await db.from("bots").insert({ owner_id: user, ...agentInput(a) }).select("*").single();
    if (error) fail(error);
    return { agent: toAgent(data, null) };
  },
  updateAgent: async (id: string, a: { name: string; description: string; prompt: string; color: AgentColor; voiceSettings?: AgentVoiceSettings }) => {
    const user = await uid();
    const { data: current, error: readError } = await db.from("bots").select("look").eq("id", id).eq("owner_id", user).single();
    if (readError) fail(readError);
    const input = agentInput(a);
    const { data, error } = await db.from("bots").update({ ...input, look: { ...current.look, ...input.look } }).eq("id", id).select("*").single();
    if (error) fail(error);
    return { agent: toAgent(data, null) };
  },
  makePrimary: async (id: string) => {
    const user = await uid();
    const { data: bot, error: botError } = await db.from("bots").select("id").eq("id", id).eq("owner_id", user).single();
    if (botError || !bot) fail(botError);
    const { error } = await db.from("profiles").update({ primary_bot_id: id }).eq("id", user);
    if (error) fail(error);
  },
  deleteAgent: async (id: string) => {
    const { error } = await db.from("bots").delete().eq("id", id);
    if (error) fail(error);
    return {};
  },
  sessions: async () => {
    const user = await uid();
    const { data, error } = await db.from("conversations").select("id,user_id,bot_id,group_id,title,is_hidden,created_at,updated_at,stop_requested_at").eq("user_id", user).eq("is_hidden", false).order("updated_at", { ascending: false }).limit(100);
    if (error) fail(error);
    return { sessions: (data ?? []).map(toSession) };
  },
  createSession: async (p: { agentId?: string; text: string; images?: string[]; messageId?: string; origin?: RecordingOrigin }) => {
    if (!p.agentId) throw new AgentApiError(400, "bot_required", "Choose your bot first");
    const { session } = await agentApi.openBotThread(p.agentId);
    await addUserMessage(session.id, p.text, p.images, p.messageId, p.origin);
    return { session: { ...session, status: "running" } as SessionInfo };
  },
  openBotThread: async (botId: string) => {
    await uid();
    const { data, error } = await db.rpc("open_bot_thread", { p_bot: botId });
    if (error) fail(error);
    return { session: toSession(data) };
  },
  session: async (id: string) => {
    const { data, error } = await db.from("conversations").select("*").eq("id", id).single();
    if (error) fail(error);
    return { session: toSession(data) };
  },
  renameSession: async (id: string, title: string) => {
    const { error } = await db.from("conversations").update({ title }).eq("id", id);
    if (error) fail(error);
    return {};
  },
  deleteSession: async (id: string) => {
    const { error } = await db.from("conversations").delete().eq("id", id);
    if (error) fail(error);
    return {};
  },
  setMessagePinned: async (id: string, pinned: boolean) => {
    const user = await uid();
    const { data: current, error: readError } = await db.from("messages").select("metadata").eq("id", id).eq("user_id", user).single();
    if (readError) fail(readError);
    const metadata = { ...(current?.metadata && typeof current.metadata === "object" ? current.metadata : {}), pinned };
    const { data, error } = await db.from("messages").update({ metadata }).eq("id", id).eq("user_id", user).select("id").maybeSingle();
    if (error) fail(error);
    if (!data) throw new AgentApiError(404, "not_found", "Message not found");
    return { pinned };
  },
  events: async (id: string) => {
    const user = await uid();
    // The conversation row and the channel list are independent: fetch them in
    // parallel instead of one round trip after the other.
    const [{ data: current, error: currentError }, { data: channels, error: channelError }] = await Promise.all([
      db.from("conversations").select("id,bot_id,group_id,created_at").eq("id", id).eq("user_id", user).single(),
      db.from("channel_identities").select("conversation_id").eq("user_id", user),
    ]);
    if (currentError) fail(currentError);
    if (channelError) fail(channelError);
    const channelIds = new Set<string>((channels || []).map((c: any) => c.conversation_id));
    let threadIds = [id];
    if (current.bot_id && !channelIds.has(id)) {
      // Only the latest 150 messages are ever shown, and 150 messages span at
      // most 150 threads, so the bot timeline only needs its newest threads.
      // The old code paged through EVERY conversation of this bot from the
      // oldest one up — an unbounded sequential scan that made opening a
      // well-used bot chat take many seconds on a cold load. Scan newest-first
      // and stop as soon as enough threads are collected (one page in practice).
      const MAX_TIMELINE_THREADS = 200;
      const rows: any[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data: page, error } = await db.from("conversations").select("id,bot_id,group_id,created_at").eq("user_id", user).eq("bot_id", current.bot_id).order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + 499);
        if (error) fail(error);
        rows.push(...page);
        if (page.length < 500) break;
        if (newestTimelineIds(rows, current.bot_id, current.group_id, channelIds, MAX_TIMELINE_THREADS).length >= MAX_TIMELINE_THREADS) break;
      }
      threadIds = newestTimelineIds(rows, current.bot_id, current.group_id, channelIds, MAX_TIMELINE_THREADS);
    }
    const data: any[] = [];
    // Only the latest HISTORY_LIMIT messages are loaded: reading a bot's whole history (with
    // transcripts and images in metadata) made opening a chat take minutes on phones.
    const HISTORY_LIMIT = 150;
    const chunks: string[][] = [];
    for (let chunk = 0; chunk < threadIds.length; chunk += 100) chunks.push(threadIds.slice(chunk, chunk + 100));
    const pages = await Promise.all(chunks.map(async (ids) => {
      const { data: page, error } = await db.from("messages").select("id,conversation_id,user_id,role,bot_id,content,metadata,created_at").eq("user_id", user).in("conversation_id", ids).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(HISTORY_LIMIT);
      if (error) fail(error);
      return page ?? [];
    }));
    for (const page of pages) data.push(...page);
    data.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
    if (data.length > HISTORY_LIMIT) data.splice(0, data.length - HISTORY_LIMIT);
    const events: RawEvent[] = [];
    let inProgress: string | null = null;
    let resumeClaim: { id: string; transcript: RawEvent[]; createdAt: string } | null = null;
    const embeddedUsers = new Set((data || []).flatMap((m: any) => (m.metadata?.transcript || []).filter((e: RawEvent) => e.type === "user.message").map((e: RawEvent) => e.id)));
    for (const m of data ?? []) {
      if (isInternalMessage(m.metadata)) continue;
      if (m.role === "user") {
        if (embeddedUsers.has(m.id)) continue;
        const imgs: string[] = Array.isArray(m.metadata?.images) ? m.metadata.images : [];
        events.push({ id: m.id, type: "user.message", voiceOrigin: m.metadata?.voiceOrigin, recordingId: m.metadata?.recordingId, pinned: m.metadata?.pinned === true, at: m.created_at, content: [{ type: "text", text: m.content }, ...imgs.map((url) => ({ type: "image", source: { type: "url", url } }))] });
      } else {
        if (m.metadata?.in_progress === true) {
          const transcript = (Array.isArray(m.metadata.transcript) ? m.metadata.transcript : []) as RawEvent[];
          events.push({ id: m.id + "-run", type: "session.status_running", messageId: m.id });
          events.push(...transcript.filter((event) => event.type !== "session.status_running"));
          if (isFreshProgress(m.metadata)) { inProgress = m.id; continue; }
          if (m === (data ?? [])[(data ?? []).length - 1] && !running.has(id) && !resumeClaim) { resumeClaim = { id: m.id, transcript, createdAt: m.created_at }; continue; }
          events.push({ id: m.id + "-cut", type: "agent.message", parts: [{ type: "text", text: "The reply was interrupted. Send your message again and I'll continue.", stream_id: m.id + "-cut" }] });
          events.push({ id: m.id + "-idle", type: "session.status_idle", stop_reason: { type: "interrupted" } });
          continue;
        }
        if (Array.isArray(m.metadata?.transcript)) {
          const transcript = m.metadata.transcript as RawEvent[];
          if (!transcript.some((event) => event.type === "session.status_running")) events.push({ id: m.id + "-run", type: "session.status_running", messageId: m.id, pinned: m.metadata?.pinned === true });
          events.push(...transcript.map((event) => event.type === "session.status_running" ? { ...event, messageId: m.id, pinned: m.metadata?.pinned === true } : event));
          events.push({ id: m.id + "-idle", type: "session.status_idle", stop_reason: { type: "end_turn" } });
          continue;
        }
        events.push({ id: m.id + "-run", type: "session.status_running", messageId: m.id, pinned: m.metadata?.pinned === true });
        for (const e of (m.metadata?.events ?? []) as RawEvent[]) events.push({ ...e, id: m.id + e.id });
        events.push({ id: m.id + "-t", type: "agent.message", parts: [{ type: "text", text: m.content, stream_id: m.id }] });
        events.push({ id: m.id + "-idle", type: "session.status_idle", stop_reason: { type: "end_turn" } });
      }
    }
    if (inProgress && !running.has(id)) watchSavedReply(id, inProgress);
    if (resumeClaim && !running.has(id)) {
      const stale = resumeClaim;
      const claim = newLive();
      running.set(id, claim);
      void reclaimStaleReply(id, stale.id, stale.transcript, stale.createdAt).then((ok) => {
        if (ok) { void startReply(id, claim).catch(() => {}); return; }
        // Not resumable (too old, already tried, or another device took it): show the notice with the Retry button.
        if (running.get(id) === claim) running.delete(id);
        const cut: RawEvent[] = [{ id: stale.id + "-cut", type: "agent.message", parts: [{ type: "text", text: "The reply was interrupted. Send your message again and I'll continue.", stream_id: stale.id + "-cut" }] }, { id: stale.id + "-idle", type: "session.status_idle", stop_reason: { type: "interrupted" } }];
        cut.forEach((e) => { claim.events.push(e); claim.subs.forEach((f) => f(e)); });
      }).catch(() => { if (running.get(id) === claim) running.delete(id); });
    }
    // A message saved just before a reload whose reply never started: start it once.
    const last = [...(data || [])].reverse().find((m: any) => !isInternalMessage(m.metadata));
    if (!inProgress && !running.has(id) && last?.role === "user" && conversationIdOf(last) === id) {
      const age = Date.now() - Date.parse(last.created_at);
      let done = true;
      try { done = sessionStorage.getItem(resumeKey(last.id)) === "1"; if (!done) sessionStorage.setItem(resumeKey(last.id), "1"); } catch { /* storage unavailable: skip */ }
      if (!done && age > 12000 && age < 10 * 60000) { const claim = newLive(); running.set(id, claim); void startReply(id, claim).catch(() => {}); }
    }
    const live = running.get(id);
    const ids = new Set(events.map((event) => event.id));
    return { events: [...events, ...(live?.events || []).filter((event) => !ids.has(event.id))], status: live ? "running" : "idle" };
  },
  send: (id: string, text: string, images?: string[], messageId?: string, origin?: RecordingOrigin) => addUserMessage(id, text, images, messageId, origin),
  sendInternal: (id: string, text: string) => addUserMessage(id, text, [], crypto.randomUUID(), {}, true),
  interrupt: async (id: string) => {
    // Leaving the chat never stops the reply; only this explicit stop does.
    await db.from("conversations").update({ stop_requested_at: new Date().toISOString() }).eq("id", id);
    running.get(id)?.ctl.abort();
    return { status: "idle" };
  },
  requests: async (_id: string) => ({ requests: [] as AgentRequest[], sessions: [] as any[] }),
  tasks: async () => ({ tasks: [] as { id: string; agentId: string; title: string | null; attention: string; statusLine: string | null; openRequests: number; helpers: number; lastActivityAt: string }[] }),
  taskSessions: async (_id: string) => ({ sessions: [] as { id: string }[] }),
  media: async (p: { kind: "image" | "video"; prompt: string; aspect?: string; duration?: number; model?: string; idempotencyKey?: string }): Promise<{ runId: string; token: string; model: string; status: string }> => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new AgentApiError(401, "unauthorized", "Sign in required");
    const response = await fetch("/api/agent/media", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` }, body: JSON.stringify(p) });
    const body = await response.json();
    if (!response.ok) throw new AgentApiError(response.status, body.error?.code || "media_failed", body.error?.message || "Media generation failed");
    return body;
  },
};

export async function mediaStatus(runId: string, token: string) {
  const response = await fetch(`/api/public/media-status/${encodeURIComponent(runId)}?t=${encodeURIComponent(token)}`);
  const body = await response.json();
  if (!response.ok) throw new AgentApiError(response.status, "media_status_failed", body.error || "Could not check media");
  return body as { status: string; urls: string[]; error?: string };
}

/* ---------------- events ---------------- */

export type RawEvent = {
  internal?: boolean;
  id: string;
  type: string;
  at?: string;
  voiceOrigin?: "recording";
  recordingId?: string;
  messageId?: string;
  pinned?: boolean;
  parts?: any[];
  part?: any;
  content?: any[];
  text?: string;
  stop_reason?: { type: string };
};

/** Subscribes to a conversation's live reply; stays open (idle) until aborted. */
export async function openStream(sessionId: string, onEvent: (e: RawEvent) => boolean | void, signal: AbortSignal) {
  await new Promise<void>((resolve) => {
    let attached: Live | null = null;
    const listener = (e: RawEvent) => { onEvent(e); };
    const tick = () => {
      const live = running.get(sessionId) ?? null;
      if (live && live !== attached) {
        attached?.subs.delete(listener);
        attached = live;
        live.events.forEach((e) => onEvent(e));
        live.subs.add(listener);
      }
    };
    tick();
    const t = setInterval(tick, 150);
    signal.addEventListener("abort", () => { clearInterval(t); attached?.subs.delete(listener); resolve(); });
  });
}
