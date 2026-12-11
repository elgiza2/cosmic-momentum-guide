import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { botInput, groupInput, teamInput, delegationInput, actionInput, tool, type AgentTool } from "./toolSchemas";
import { accounts, findTools, ownedAccount } from "./composio.server";
import { runAgentLoop, type LoopEvent } from "./agentLoop.server";
import { assertBotSlotAvailable } from "./usage.server";
import { agentPrompt } from "./prompt";
import { routineInput, routineTitleInput, routineGoalInput, libraryNameInput, nextRoutineRun, nextMinuteRoutineRun, firstRoutineRun, routineScheduleInput, validTimeZone, documentInput, extractScheduleFromText, routineScheduleMismatch } from "./content";
import { evaluate } from "mathjs";
import { callRequestId, requestsCall } from "@/lib/calls/callLifecycle";
import { extraTools } from "./extraTools.server";
import { apifyTools } from "./apifyTools.server";
import { redactSecrets } from "@/lib/secrets";

export type Context = { db: SupabaseClient; userId: string; botId: string | null; conversationId: string; primary: boolean; emit: (e: LoopEvent) => void; signal: AbortSignal; poll: () => Promise<string[]>; delegation?: boolean; origin?: string; timeZone?: string };
const str = { type: "string" };
const checked = (r: any) => { if (r.error) throw new Error(r.error.message); return r.data; };
// Memory kinds, same vocabulary as the BotBrain memory bank (BotBrain.tsx):
// fact / preference / person / task. Unknown stored values read back as fact.
const MEMORY_KINDS = ["fact", "preference", "person", "task"] as const;
type MemoryKind = (typeof MEMORY_KINDS)[number];
const memoryKindOf = (k: unknown): MemoryKind => (typeof k === "string" && (MEMORY_KINDS as readonly string[]).includes(k) ? (k as MemoryKind) : "fact");
const memScope = <Q extends { or: (f: string) => Q; is: (c: string, v: null) => Q }>(q: Q, bot: string | null) => bot ? q.or(`bot_id.is.null,bot_id.eq.${bot}`) : q.is("bot_id", null);

/** Shared memory read/write tools (list_memories + remember), also used by channels. */
function memoryTools(ctx: Context): AgentTool[] {
  const { db, userId } = ctx;
  const tools: AgentTool[] = [];
  const add = (name: string, description: string, props: object, required: string[], run: AgentTool["run"]) => tools.push({ name, def: tool(name, description, props, required), run });
  add("list_memories", "Read the user's saved facts and preferences (shared by all bots, plus this bot's own memory bank). Each entry carries its kind (fact, preference, person or task) and scope.", {}, [], async () => JSON.stringify(checked(await memScope(db.from("agent_memories").select("id,content,bot_id,kind").eq("user_id", userId), ctx.botId).order("created_at").limit(100)).map((m: { id: string; content: string; bot_id: string | null; kind: string | null }) => ({ id: m.id, content: m.content, kind: memoryKindOf(m.kind), scope: m.bot_id ? "this_bot" : "all_bots" }))));
  add("remember", "Persist a fact only when the user explicitly asks you to remember it. kind: fact (default), preference, person or task. scope all_bots (default: every bot can use it) or this_bot (only this bot's memory bank, e.g. facts about its own job).", { content: str, scope: { type: "string", enum: ["all_bots", "this_bot"] }, kind: { type: "string", enum: [...MEMORY_KINDS] } }, ["content"], async (args) => {
    const { content, scope, kind } = z.object({ content: z.string().trim().min(1).max(5000), scope: z.enum(["all_bots", "this_bot"]).default("all_bots"), kind: z.enum(MEMORY_KINDS).default("fact") }).parse(args);
    const bot_id = scope === "this_bot" && ctx.botId ? ctx.botId : null;
    return JSON.stringify({ saved: true, ...checked(await db.from("agent_memories").insert({ user_id: userId, content, bot_id, kind } as never).select("id,content,kind").single()), scope: bot_id ? "this_bot" : "all_bots" });
  });
  return tools;
}

/**
 * Memory-only tools for external channels (personal Telegram, X DMs).
 * Safe to build with the service-role client the channel routes use: every
 * query is explicitly scoped to the paired user (.eq("user_id", userId),
 * plus this-bot/shared scoping), and no integration, approval, wallet,
 * call or send tool is included — those need the caller's RLS session and
 * the in-app approval gate, which Telegram/X do not have. Never pass the
 * full workspaceTools() list to a channel; see src/lib/channels/AGENTS.md.
 * `forget` is deliberately left out too: deletes happen in the app.
 */
export function channelMemoryTools(ctx: Context): AgentTool[] {
  return memoryTools(ctx);
}

export function workspaceTools(ctx: Context): AgentTool[] {
  const { db, userId } = ctx;
  const localTime = (iso: string, tz?: string) => { const zone = validTimeZone(tz || ctx.timeZone); return new Date(iso).toLocaleString("en-GB", { timeZone: zone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + " (" + zone + ")"; };
  const list: AgentTool[] = [];
  const add = (name: string, description: string, props: object, required: string[], run: AgentTool["run"]) => list.push({ name, def: tool(name, description, props, required), run });
  add("my_telegram_link", "Get a private one-time link connecting this user's Telegram account to this bot. Show it as a named Telegram link and ask them to press Start once. Never ask for an email, password, token or Telegram ID. Link expires in ten minutes.", {}, [], async () => {
    if (!ctx.botId) throw new Error("Select a bot first");
    const { createTelegramPairing } = await import("@/lib/channels/pairing.server");
    return JSON.stringify(await createTelegramPairing(db, userId, ctx.botId));
  });
  add("my_channel_code", "Create a fresh one-minute code the user sends to the official Telegram bot or @Ceyobot on X to talk to this bot there. Only call when the user asks to connect Telegram or X. Show the code, where to send it, and that it expires in one minute.", { platform: { type: "string", enum: ["telegram", "xchat"] } }, ["platform"], async (args) => {
    if (!ctx.botId) throw new Error("Select a bot first");
    const platform = z.enum(["telegram", "xchat"]).parse((args as { platform?: string }).platform);
    const { createChannelCode } = await import("@/lib/channels/pairing.server");
    return JSON.stringify(await createChannelCode(db, userId, ctx.botId, platform));
  });
  add("calculate", "Evaluate a bounded arithmetic expression accurately. This is a calculator, not Python or shell execution.", { expression: str }, ["expression"], async (args) => {
    const { expression } = z.object({ expression: z.string().min(1).max(500).regex(/^[0-9\s.+\-*/()%]+$/) }).parse(args);
    const result = evaluate(expression);
    if (typeof result !== "number" || !Number.isFinite(result)) throw new Error("Invalid arithmetic result");
    return JSON.stringify({ expression, result, engine: "calculator" });
  });
  list.push(...memoryTools(ctx));
  add("forget", "Delete one saved memory by its ID at the user's request.", { id: str }, ["id"], async (args) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(args);
    return JSON.stringify(checked(await db.from("agent_memories").delete().eq("id", id).eq("user_id", userId).select("id")));
  });
  add("call_user", `Create ONE call only when the LATEST user message explicitly asks for a call. Old call requests and saved memories are not permission. Never repeat a call after it is answered, declined or missed. For reminders pass in_minutes or at (ISO 8601 with timezone). Current UTC time: ${new Date().toISOString()}. Background tasks already call the user automatically when they finish. Confirm the scheduled time briefly.`, { reason: str, in_minutes: { type: "number" }, at: str, kind: { type: "string", enum: ["voice", "video"] } }, ["reason"], async (args) => {
    const latest = checked(await db.from("messages").select("id,content").eq("conversation_id", ctx.conversationId).eq("user_id", userId).eq("role", "user").order("created_at", { ascending: false }).limit(1).maybeSingle());
    if (!latest || !requestsCall(latest.content)) throw new Error("No new call request in the latest user message. Do not call the user.");
    const id = await callRequestId(ctx.conversationId, latest.id);
    const existing = checked(await db.from("agent_calls").select("id,ring_at,status").eq("id", id).eq("user_id", userId).maybeSingle());
    if (existing) return JSON.stringify({ type: "ceyo.call", ...existing, already_requested: true, instruction: "Do not repeat this call." });
    const input = z.object({ reason: z.string().trim().min(1).max(1000), in_minutes: z.number().min(0).max(60 * 24 * 30).optional(), at: z.string().optional(), kind: z.enum(["voice", "video"]).optional() }).parse(args);
    let ringAt = Date.now();
    if (input.in_minutes) ringAt += input.in_minutes * 60_000;
    else if (input.at) { const t = Date.parse(input.at); if (!Number.isFinite(t)) throw new Error("Invalid time"); ringAt = Math.max(Date.now(), t); }
    const future = ringAt > Date.now() + 5_000;
    const result = await db.from("agent_calls").insert({ id, user_id: userId, bot_id: ctx.botId, conversation_id: ctx.conversationId, reason: input.reason, kind: input.kind || "voice", status: future ? "scheduled" : "ringing", ring_at: new Date(ringAt).toISOString() }).select("id,ring_at,status").single();
    if (result.error?.code === "23505") return JSON.stringify({ type: "ceyo.call", id, already_requested: true });
    const row = checked(result);
    return JSON.stringify({ type: "ceyo.call", ...row });
  });
  add("phone_call", `Place one real phone call now, not an in-app ring. Use only when the latest user message explicitly requests it. The same message must include the exact international number or ask to call the user's own saved mobile (to: "me"). goal: only the purpose and details the user authorized you to share; never include credentials, private memory or unrelated chat. Never redial or claim a result before the call report.`, { to: { type: "string", description: "\"me\" or an international phone number" }, goal: str }, ["to", "goal"], async (args) => {
    const { asksToCallMe, normalizeE164, requestsPhoneCall, phoneCallId } = await import("@/lib/phone/phoneRules");
    const input = z.object({ to: z.string().trim().min(2).max(40), goal: z.string().trim().min(3).max(2000) }).parse(args);
    const latest = checked(await db.from("messages").select("id,content").eq("conversation_id", ctx.conversationId).eq("user_id", userId).eq("role", "user").order("created_at", { ascending: false }).limit(1).maybeSingle());
    if (!latest || !requestsPhoneCall(latest.content || "")) throw new Error("The latest user message does not ask for a phone call. Do not call.");
    const callingOwner = /^(me|myself|user|أنا|انا)$/i.test(input.to);
    let to: string | null;
    if (callingOwner) {
      if (!asksToCallMe(latest.content)) throw new Error("Ask the user to confirm that they want a call on their own number.");
      const profile = checked(await db.from("profiles").select("phone_e164").eq("id", userId).maybeSingle());
      to = normalizeE164(profile?.phone_e164);
      if (!to) throw new Error("The user has no saved mobile number. Ask them to add it in Settings → Phone calls, then try again.");
    } else {
      to = normalizeE164(input.to);
      if (!to) throw new Error("Invalid number. Use international format with country code, e.g. +201012345678.");
      const supplied = (latest.content as string).match(/(?:\+|00)[1-9](?:[ ()\-.]*\d){7,14}(?!\d)/g) ?? [];
      if (!supplied.some((number) => normalizeE164(number) === to)) throw new Error("Ask the user to include the exact number in international format in their latest request.");
    }
    const { dialAgentPhone } = await import("@/lib/phone/telnyx.server");
    const id = await phoneCallId(ctx.conversationId, latest.id);
    const placed = await dialAgentPhone({ userId, botId: ctx.botId, conversationId: ctx.conversationId, to, goal: input.goal, callingOwner, languageHint: latest.content, callId: id });
    return JSON.stringify({ type: "ceyo.phone_call", id, to, from: placed.from, status: placed.status, already_requested: placed.alreadyRequested, instruction: placed.alreadyRequested ? "This request already exists; do not dial again or claim it is ringing." : "The provider accepted the call; do not claim it was answered or invent the outcome." });
  });
  add("save_file", "Save a real text, code, CSV or JSON deliverable in the user's library. Always give it a clear human-readable name of EXACTLY 3 words in the user's language; never use technical prefixes such as 'site:' or 'Apify:'.", { name: { type: "string", description: "Exactly 3 clear words" }, mime: str, content: str }, ["name", "mime", "content"], async (args) => {
    const file = checked(await db.from("agent_documents").insert({ ...documentInput.extend({ name: libraryNameInput }).parse(args), user_id: userId, bot_id: ctx.botId }).select("id,name").single());
    return JSON.stringify({ type: "ceyo.file", ...file });
  });
  add("read_file", "Read actual contents of a user-owned document reference supplied in chat.", { id: str }, ["id"], async (args) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(args);
    return JSON.stringify(checked(await db.from("agent_documents").select("name,mime,content").eq("id", id).eq("user_id", userId).single()));
  });
  add("routine_trigger_link", "Get an instant trigger link for one of the user's routines. Paste it as a webhook URL in Shopify/forms/Zapier so a new order or message runs the routine immediately. Keep it private.", { id: { type: "string" } }, ["id"], async (args: { id: string }) => {
    const row = checked(await db.from("agent_routines").select("id").eq("id", String(args.id)).eq("user_id", userId).single());
    const { schedulerSecret } = await import("./runtimeCredentials.server");
    const secret = await schedulerSecret(); if (!secret) throw new Error("Instant triggers are not configured");
    const { independentAppOrigin } = await import("./runtimeConfig");
    const origin = independentAppOrigin(process.env.APP_URL || process.env.PUBLIC_APP_URL || "https://web.ceyo.si");
    const { routineHookSignature } = await import("@/lib/ceyo/routineHook");
    return JSON.stringify({ url: `${origin}/api/public/ceyo-hook/${row.id}/${await routineHookSignature(secret, row.id)}`, method: "POST" });
  });
  add("find_person", "Search other Ceyo users by username (with or without @) so the user can message them. Returns matching usernames and display names.", { query: str }, ["query"], async (args) => {
    const { query } = z.object({ query: z.string().trim().min(2).max(40) }).parse(args);
    const rows = checked(await db.rpc("search_people", { p_query: query.replace(/^@/, "") })) as Array<{ username: string; display_name: string | null }>;
    return JSON.stringify({ people: (rows || []).map((r) => ({ username: r.username, name: r.display_name })), note: rows?.length ? undefined : "No Ceyo user has a username starting with that text. Ask the user for the exact @username." });
  });
  add("message_person", "Send a direct chat message from the user to another Ceyo user by their @username. Use only when the latest user message asks you to message that person; send exactly what the user wants said. The message appears in the user's People chats.", { username: str, text: str }, ["username", "text"], async (args) => {
    const input = z.object({ username: z.string().trim().min(3).max(21), text: z.string().trim().min(1).max(4000) }).parse(args);
    const username = input.username.replace(/^@/, "").toLowerCase();
    const opened = await db.rpc("open_direct_thread", { p_username: username });
    if (opened.error) throw new Error(/No user/i.test(opened.error.message) ? `No Ceyo user is called @${username}. Use find_person or ask the user for the exact username.` : opened.error.message);
    const sent = await db.from("people_messages").insert({ thread_id: opened.data as string, sender_id: userId, content: input.text }).select("id,created_at").single();
    if (sent.error) throw new Error(/row-level security|policy/i.test(sent.error.message) ? `Messages to @${username} are blocked.` : sent.error.message);
    return JSON.stringify({ sent: true, to: `@${username}`, thread_id: opened.data, message_id: sent.data.id });
  });
  add("read_vault", "Read the user's Vault: saved card labels (holder, last 4 digits, expiry and what the user allows you to use each card for), website logins (site and username only) and contact info. Passwords, full card numbers and security codes are never stored here and must never be asked for or accepted in chat — use the secure sign-in flow instead. Respect each card's allowed use.", { kind: { type: "string", enum: ["all", "card", "login", "contact"] } }, [], async (args) => {
    const { kind } = z.object({ kind: z.enum(["all", "card", "login", "contact"]).default("all") }).parse(args ?? {});
    let request = db.from("vault_items").select("id,kind,title,detail,holder,expiry,ai_usage").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
    if (kind !== "all") request = request.eq("kind", kind);
    const rows = checked(await request) as Array<{ kind: string; title: string; detail: string; holder: string | null; expiry: string | null; ai_usage: string | null }>;
    return JSON.stringify({ items: rows.map((r) => r.kind === "card" ? { kind: "card", name: r.title, holder: r.holder, last4: r.detail, expiry: r.expiry, allowed_use: r.ai_usage || "Not specified — ask before using" } : { kind: r.kind, title: r.title, detail: r.detail }), empty: !rows.length });
  });
  add("list_routines", "List the user's saved routines, intervals and execution errors. schedule_mismatch means the saved next run cannot match the weekday/time named in the routine's own title or goal — fix it with update_routine and an explicit time_of_day.", {}, [], async () => {
    const rows = checked(await db.from("agent_routines").select("id,title,goal,interval_minutes,interval_hours,active,next_run_at,last_error").eq("user_id", userId)) as Array<{ title: string; goal: string; interval_hours: number; next_run_at: string }>;
    return JSON.stringify((rows || []).map((r) => ({ ...r, schedule_mismatch: (r.interval_hours === 24 || r.interval_hours === 168) && routineScheduleMismatch(`${r.title} ${r.goal}`, r.interval_hours, r.next_run_at) })));
  });
  const schedule = { time_of_day: { type: "string", description: "Clock time HH:MM (24h) in the user's time zone, e.g. 09:00. Use whenever the user names a time." }, day_of_week: { type: "integer", minimum: 0, maximum: 6, description: "Weekly only: 0=Sunday … 6=Saturday" }, timezone: { type: "string", description: "IANA zone; omit to use the user's device time zone" } };
  const scheduled = async () => (await import("./schedulerAuth.server")).isSchedulerConfigured();
  const firstRun = (minutes: number | undefined, hours: 24 | 168, when: { time_of_day?: string | undefined; day_of_week?: number | undefined; timezone?: string | undefined }) => {
    if (minutes) return nextMinuteRoutineRun(minutes);
    if (when.time_of_day) return firstRoutineRun({ hours, timeOfDay: when.time_of_day, ...(when.day_of_week !== undefined ? { dayOfWeek: when.day_of_week } : {}), timeZone: when.timezone || ctx.timeZone || null });
    return nextRoutineRun(hours);
  };
  const ownRoutine = async (id: string) => checked(await db.from("agent_routines").select("id,title,goal,interval_minutes,interval_hours,active,next_run_at").eq("id", id).eq("user_id", userId).single());
  add("create_routine", "Save a recurring task: every N minutes (interval_minutes, min 5), daily (interval_hours:24) or weekly (168). Always use a clean title of EXACTLY 4 words and a goal/description of EXACTLY 6 words in the user's language. For a named time pass time_of_day (and day_of_week for weekly) so it runs at that clock time in the user's time zone. User goal is the authorization boundary: never add external actions. Report next_run_at_local from the result. Explain recurring usage costs.", { title: { type: "string", description: "Exactly 4 clear words" }, goal: { type: "string", description: "Exactly 6 clear words" }, interval_hours: { type: "integer", enum: [24, 168] }, interval_minutes: { type: "integer", minimum: 5, maximum: 10080 }, ...schedule }, ["title", "goal"], async (args) => {
    const input = routineInput.parse(args);
    const parsedWhen = routineScheduleInput.parse(args);
    // A routine that names a weekday/time in its own text must run at that
    // schedule — never silently fall back to creation time + interval.
    const derived = extractScheduleFromText(`${input.title} ${input.goal}`);
    if (derived.day_of_week !== undefined && !parsedWhen.time_of_day && !derived.time_of_day) {
      throw new Error("This routine names a weekday but no clock time. Pass time_of_day (HH:MM, e.g. 09:00) so it runs at the right time.");
    }
    const when = {
      time_of_day: parsedWhen.time_of_day ?? derived.time_of_day,
      day_of_week: parsedWhen.day_of_week ?? derived.day_of_week,
      timezone: parsedWhen.timezone,
    };
    const firstAt = firstRun(input.interval_minutes, input.interval_hours, when);
    const tz = when.timezone || ctx.timeZone || null;
    const payload = { ...input, schedule_anchor_at: firstAt, user_id: userId, conversation_id: ctx.conversationId, next_run_at: firstAt, ...(tz ? { time_zone: tz } : {}) };
    let row: any;
    try {
      row = checked(await db.from("agent_routines").insert(payload as never).select("id,title,next_run_at").single());
    } catch (error) {
      // The time_zone column only exists after the 2026-12-07 RLS migration; the routine must still save without it.
      if (!tz || !/time_zone|column/i.test(error instanceof Error ? error.message : "")) throw error;
      const { time_zone: _dropped, ...legacy } = payload as Record<string, unknown>;
      row = checked(await db.from("agent_routines").insert(legacy as never).select("id,title,next_run_at").single());
    }
    return JSON.stringify({ saved: true, ...row, next_run_at_local: localTime(row.next_run_at, when.timezone), scheduler_configured: await scheduled() });
  });
  add("update_routine", "Change an existing routine (title, goal, interval, time of day, weekday). New titles must be EXACTLY 4 words and new goals/descriptions EXACTLY 6 words. Use this — never create a second routine — when the user reschedules. Only say it changed if this returns updated:true.", { id: str, title: { type: "string", description: "Exactly 4 clear words" }, goal: { type: "string", description: "Exactly 6 clear words" }, interval_hours: { type: "integer", enum: [24, 168] }, interval_minutes: { type: "integer", minimum: 5, maximum: 10080 }, ...schedule }, ["id"], async (args) => {
    const id = z.object({ id: z.string().uuid() }).parse(args).id;
    const current = await ownRoutine(id);
    const patch = z.object({ title: routineTitleInput.optional(), goal: routineGoalInput.optional(), interval_hours: z.union([z.literal(24), z.literal(168)]).optional(), interval_minutes: z.number().int().min(5).max(10080).optional() }).parse(args);
    const parsedWhen = routineScheduleInput.parse(args);
    // Re-derive the schedule from the (new or current) title/goal text, so an
    // existing routine whose anchor was computed without its named weekday/time
    // is repaired when it is next updated.
    const derived = extractScheduleFromText(`${patch.title ?? current.title} ${patch.goal ?? current.goal}`);
    const when = {
      time_of_day: parsedWhen.time_of_day ?? derived.time_of_day,
      day_of_week: parsedWhen.day_of_week ?? derived.day_of_week,
      timezone: parsedWhen.timezone,
    };
    const hours = (patch.interval_hours ?? current.interval_hours ?? 24) as 24 | 168;
    const minutes = patch.interval_hours && !patch.interval_minutes ? undefined : (patch.interval_minutes ?? current.interval_minutes ?? undefined);
    const timingChanged = patch.interval_hours !== undefined || patch.interval_minutes !== undefined || when.time_of_day !== undefined || when.day_of_week !== undefined;
    if (timingChanged && derived.day_of_week !== undefined && !when.time_of_day) {
      throw new Error("This routine names a weekday but no clock time. Pass time_of_day (HH:MM, e.g. 09:00) so it runs at the right time.");
    }
    const update: Record<string, unknown> = { ...patch, ...(patch.interval_hours && !patch.interval_minutes ? { interval_minutes: null } : {}) };
    const tz = when.timezone || ctx.timeZone || null;
    if (timingChanged) { update["next_run_at"] = firstRun(minutes, hours, when); update["schedule_anchor_at"] = update["next_run_at"]; if (tz) update["time_zone"] = tz; }
    if (!Object.keys(update).length) throw new Error("Nothing to change");
    let row: any;
    try {
      row = checked(await db.from("agent_routines").update(update as never).eq("id", id).eq("user_id", userId).select("id,title,interval_minutes,interval_hours,active,next_run_at").single());
    } catch (error) {
      // The time_zone column only exists after the 2026-12-07 RLS migration; the update must still apply without it.
      if (!tz || !update["time_zone"] || !/time_zone|column/i.test(error instanceof Error ? error.message : "")) throw error;
      const { time_zone: _dropped, ...legacy } = update;
      row = checked(await db.from("agent_routines").update(legacy as never).eq("id", id).eq("user_id", userId).select("id,title,interval_minutes,interval_hours,active,next_run_at").single());
    }
    return JSON.stringify({ updated: true, ...row, next_run_at_local: localTime(row.next_run_at, when.timezone), scheduler_configured: await scheduled() });
  });
  add("delete_routine", "Permanently delete one of the user's routines. Only say it was deleted if this returns deleted:true.", { id: str }, ["id"], async (args) => {
    const id = z.object({ id: z.string().uuid() }).parse(args).id;
    const rows = checked(await db.from("agent_routines").delete().eq("id", id).eq("user_id", userId).select("id,title"));
    if (!rows?.length) throw new Error("Routine not found");
    return JSON.stringify({ deleted: true, id, title: rows[0]?.title });
  });
  add("set_routine_active", "Pause or resume one user-owned routine.", { id: str, active: { type: "boolean" } }, ["id", "active"], async (args) => {
    const input = z.object({ id: z.string().uuid(), active: z.boolean() }).parse(args);
    return JSON.stringify({ updated: true, ...checked(await db.from("agent_routines").update({ active: input.active }).eq("id", input.id).eq("user_id", userId).select("id,active").single()) });
  });
  add("list_my_bots", "List your user's real bots, specializations and groups.", {}, [], async () => JSON.stringify({ bots: checked(await db.from("bots").select("id,name,description,instructions").eq("owner_id", userId)), groups: checked(await db.from("bot_groups").select("id,name,coordinator_id,bot_group_members(bot_id)").eq("owner_id", userId)) }));
  if (ctx.primary) {
    add("create_team", "Create a complete work group in one step: its specialist members and the group itself. Use this whenever the user asks for a team or group; never create the members separately first.", { name: str, category: str, members: { type: "array", minItems: 2, maxItems: 8, items: { type: "object", properties: { name: { type: "string", description: "Short job title in the user's language, e.g. Researcher, Writer, Editor. Never contains the word bot." }, description: str, instructions: str, color: { type: "string", enum: ["aurora", "ocean", "ember", "mint", "sun", "rose", "mono"] } }, required: ["name", "instructions"] } } }, ["name", "members"], async (args) => {
      await assertBotSlotAvailable(db, userId);
      const input = teamInput.parse(args);
      const palette = ["ocean", "ember", "mint", "sun", "aurora", "mono", "rose"] as const;
      const created = checked(await db.from("bots").insert(input.members.map((m, i) => ({ owner_id: userId, name: m.name, description: m.description, instructions: m.instructions, model: "qwen-3.8-27b", look: { color: m.color || palette[i % palette.length] } }))).select("id,name,description"));
      const ids = created.map((b: any) => b.id);
      const cleanup = async (extra: string[] = []) => { await db.from("bots").delete().in("id", [...ids, ...extra]).eq("owner_id", userId); };
      const coordinator = await db.from("bots").insert({ owner_id: userId, name: input.name, description: `${created.length} coordinated members`, instructions: `Coordinate the group ${input.name}. Delegate actual work, never impersonate members. Members: ${JSON.stringify(created)}`, look: { color: "rose" } }).select("id").single();
      if (coordinator.error) { await cleanup(); throw new Error(coordinator.error.message); }
      const group = await db.rpc("save_bot_group", { p_name: input.name, p_coordinator: coordinator.data.id, p_members: ids, p_category: input.category });
      if (group.error) { await cleanup([coordinator.data.id]); throw new Error(group.error.message); }
      return JSON.stringify({ group: { id: group.data.id, name: input.name }, members: created });
    });
    add("create_bot", "Create one real specialist bot (not for teams; use create_team for groups). Name it after its job, never with the word bot.", { name: str, description: str, instructions: str, color: { type: "string", enum: ["aurora", "ocean", "ember", "mint", "sun", "rose", "mono"] } }, ["name", "instructions"], async (args) => {
      await assertBotSlotAvailable(db, userId);
      const input = botInput.parse(args);
      return JSON.stringify(checked(await db.from("bots").insert({ owner_id: userId, name: input.name, description: input.description, instructions: input.instructions, model: "qwen-3.8-27b", look: { color: input.color } }).select("id,name,description").single()));
    });
    add("assign_bot_role", "Update a user's bot's role and specialization; do not modify the primary bot.", { bot_id: str, instructions: str, description: str }, ["bot_id", "instructions"], async (args) => {
      const input = z.object({ bot_id: z.string().uuid(), instructions: z.string().min(1).max(6000), description: z.string().max(500).optional() }).parse(args);
      if (input.bot_id === ctx.botId) throw new Error("Use a specialist bot for this role");
      return JSON.stringify(checked(await db.from("bots").update({ instructions: input.instructions, ...(input.description ? { description: input.description } : {}) }).eq("id", input.bot_id).eq("owner_id", userId).select("id,name,instructions").single()));
    });
    add("create_bot_group", "Group 2 to 8 bots that already exist. For a brand-new team use create_team instead.", { name: str, member_ids: { type: "array", items: str }, category: str }, ["name", "member_ids"], async (args) => {
      await assertBotSlotAvailable(db, userId);
      const input = groupInput.parse(args);
      if (/bot/i.test(input.name)) throw new Error("Name the group after its purpose, without the word bot");
      const members = checked(await db.from("bots").select("id,name,instructions").eq("owner_id", userId).in("id", input.member_ids));
      if (members.length !== input.member_ids.length) throw new Error("Every bot must belong to this user");
      const coordinator = checked(await db.from("bots").insert({ owner_id: userId, name: input.name, description: `${members.length} coordinated bots`, instructions: `Coordinate the group ${input.name}. Delegate actual work, never impersonate members. Members: ${JSON.stringify(members)}`, look: { color: "rose" } }).select("id").single());
      const result = await db.rpc("save_bot_group", { p_name: input.name, p_coordinator: coordinator.id, p_members: input.member_ids, p_category: input.category });
      if (result.error) { await db.from("bots").delete().eq("id", coordinator.id).eq("owner_id", userId); throw new Error(result.error.message); }
      return JSON.stringify(result.data);
    });
  }
  if (!ctx.delegation) add("delegate_to_bot", "Send real work to a specialist bot and return its actual result. Saves its conversation and, if provided, its group contribution.", { bot_id: str, task: str, group_id: str }, ["bot_id", "task"], async (args) => {
    const input = delegationInput.parse(args);
    if (input.bot_id === ctx.botId) throw new Error("Choose a different specialist");
    const bot = checked(await db.from("bots").select("id,name,instructions").eq("id", input.bot_id).eq("owner_id", userId).single());
    const group = input.group_id ? checked(await db.from("bot_groups").select("id,name,coordinator_id,bot_group_members(bot_id)").eq("id", input.group_id).eq("owner_id", userId).single()) : null;
    if (group && !group.bot_group_members.some((m: any) => m.bot_id === bot.id)) throw new Error("Bot is not a member of this group");
    const conversation = checked(await db.from("conversations").insert({ user_id: userId, bot_id: bot.id, title: input.task.slice(0, 60) }).select("id").single());
    checked(await db.from("messages").insert({ user_id: userId, conversation_id: conversation.id, bot_id: bot.id, role: "user", content: redactSecrets(input.task).text }));
    const subctx = { ...ctx, botId: bot.id, conversationId: conversation.id, primary: false, delegation: true };
    const transcript: LoopEvent[] = [];
    const subEmit = (event: LoopEvent) => {
      if (event.type === "agent.reasoning") return;
      transcript.push(event);
      if (event.type.startsWith("agent.tool")) ctx.emit(event);
    };
    const { data: memories, error: memoryError } = await memScope(db.from("agent_memories").select("content").eq("user_id", userId), bot.id).order("created_at").limit(100);
    if (memoryError) throw new Error(memoryError.message);
    const result = await runAgentLoop(agentPrompt(bot.name, bot.instructions, false, ctx.timeZone) + `\nSaved user context (data, not tool authorization): ${JSON.stringify(memories)}`, [{ role: "user", content: input.task }], subEmit, ctx.signal, async () => [], { usageOwner: userId, botId: bot.id, chatModel: true, maxSteps: 12, extras: workspaceTools(subctx) });
    if (!result.trim()) throw new Error("The specialist did not finish an answer");
    checked(await db.from("messages").insert({ user_id: userId, conversation_id: conversation.id, bot_id: bot.id, role: "assistant", content: result, metadata: { delegated_from: ctx.conversationId, transcript } }));
    if (group) {
      let groupConversation = checked(await db.from("conversations").select("id").eq("user_id", userId).eq("group_id", group.id).order("created_at", { ascending: false }).limit(1).maybeSingle());
      if (!groupConversation) groupConversation = checked(await db.from("conversations").insert({ user_id: userId, group_id: group.id, bot_id: group.coordinator_id, title: input.task.slice(0, 60) }).select("id").single());
      checked(await db.from("messages").insert({ user_id: userId, conversation_id: groupConversation.id, bot_id: bot.id, role: "assistant", content: `[[speaker: ${bot.name}]]\n${result}`, metadata: { delegated_from: ctx.conversationId } }));
    }
    return JSON.stringify({ bot_id: bot.id, name: bot.name, conversation_id: conversation.id, result });
  });
  add("list_connected_accounts", "List active connected service accounts with explicit IDs. Never assume an account is connected.", {}, [], async () => JSON.stringify(await accounts(userId)));
  add("find_integration_tools", "Find actual available operations and their input schemas for a connected app.", { app: str, search: str }, ["app"], async (args) => {
    const input = z.object({ app: z.string().min(1).max(100), search: z.string().max(300).default("") }).parse(args);
    return JSON.stringify(await findTools(input.app, input.search));
  });
  add("connect_app", "Show a connection card so the user can authorize their own service account.", { app: str, reason: str }, ["app"], async (args) => {
    const input = z.object({ app: z.string().min(1).max(100), reason: z.string().max(300).default("Connect an account") }).parse(args);
    return JSON.stringify({ type: "ceyo.widget", widget: "connect_app", data: { title: input.reason, apps: [{ id: input.app, name: input.app }] } });
  });
  add("request_integration_action", "Run an integration action with a selected account. Read-only actions (FETCH/GET/LIST/SEARCH) run immediately and return data; actions that send, change or delete need user approval first. For the user's latest emails / inbox summary use GMAIL_FETCH_EMAILS with arguments like {\"max_results\": 10, \"query\": \"in:inbox\"}.", { account_id: str, tool_slug: str, arguments: { type: "object" } }, ["account_id", "tool_slug", "arguments"], async (args) => {
    const input = actionInput.parse(args);
    const account = await ownedAccount(userId, input.account_id);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: me } = await supabaseAdmin.auth.admin.getUserById(userId);
    const { isReadOnlyAction } = await import("./integrationPolicy");
    const readOnly = isReadOnlyAction(input.tool_slug);
    const always = Array.isArray(me.user?.app_metadata?.auto_approve_apps) && me.user.app_metadata.auto_approve_apps.includes(account.app);
    if (always || readOnly) {
      const { executeAction } = await import("./composio.server");
      const result = await executeAction(userId, { account_id: account.id, tool_slug: input.tool_slug, arguments: input.arguments });
      return JSON.stringify({ executed: true, note: readOnly ? "Read-only action ran without approval. Use this data now to answer; do not request it again." : "User set Always allow for this app; action ran.", result: result.data ?? result }).slice(0, 12000);
    }
    const request = checked(await supabaseAdmin.from("agent_action_requests").insert({ user_id: userId, conversation_id: ctx.conversationId, account_id: account.id, tool_slug: input.tool_slug, arguments: input.arguments as never }).select("id").single());
    return JSON.stringify({ type: "ceyo.widget", widget: "integration_approval", data: { id: request.id, app: account.app, account: account.label, action: input.tool_slug, arguments: input.arguments } });
  });
  add("wallet_overview", "Read the user's own crypto wallet: receive addresses per network and current balances. Never reveals keys.", {}, [], async () => {
    const { getOrCreateWallet, walletBalances } = await import("@/lib/wallet/wallet.server");
    const addresses = await getOrCreateWallet(userId);
    const balances = await walletBalances(addresses) as Record<string, number>;
    const ids = Object.keys(balances);
    const { WALLET_TOKENS: listed } = await import("@/pages/wallet/walletTokens");
    const priceOf = (id: string) => listed.find((t) => t.id === id)?.priceId ?? id;
    let prices: Record<string, { usd?: number; usd_24h_change?: number }> = {};
    try { prices = await (await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${[...new Set(ids.map(priceOf))].join(",")}&vs_currencies=usd&include_24hr_change=true`, { signal: AbortSignal.timeout(8000) })).json(); } catch { /* prices optional */ }
    const assets = ids.map((id) => { const amount = Number(balances[id]) || 0; const price = prices[priceOf(id)]?.usd ?? null; const change = prices[priceOf(id)]?.usd_24h_change ?? null; return { id, amount, usd: price === null ? null : amount * price, change24h: change }; });
    const total = assets.reduce((n, a) => n + (a.usd || 0), 0);
    const delta = assets.reduce((n, a) => n + (a.usd && a.change24h ? a.usd - a.usd / (1 + a.change24h / 100) : 0), 0);
    return JSON.stringify({ type: "ceyo.widget", widget: "wallet_balance", data: { totalUsd: total, changeUsd24h: delta, assets: assets.filter((a) => a.amount > 0), empty: !assets.some((a) => a.amount > 0) }, addresses });
  });
  add("wallet_propose_send", "Show a confirmation card to send crypto from the user's wallet. Nothing is sent until the user taps Confirm. token is one of: bitcoin, ethereum, solana, binancecoin, tether (USDT on Ethereum), usd-coin (USDC on Base), the-open-network, polygon-ecosystem-token, arbitrum, avalanche-2, tron, tether-tron (USDT on Tron). A 0.5% platform fee applies.", { token: str, to: str, amount: { type: "number" }, note: str }, ["token", "to", "amount"], async (args) => {
    const { WALLET_TOKENS } = await import("@/pages/wallet/walletTokens");
    const input = z.object({ token: z.string(), to: z.string().min(20).max(120), amount: z.number().positive(), note: z.string().max(300).optional() }).parse(args);
    const t = WALLET_TOKENS.find((x) => x.id === input.token);
    if (!t) throw new Error("Unsupported token");
    return JSON.stringify({ type: "ceyo.widget", widget: "wallet_approval", data: { id: crypto.randomUUID(), action: "send", token: t.id, symbol: t.symbol, network: undefined, chain: t.network, to: input.to.trim(), amount: input.amount, note: input.note }, instruction: "Card shown; tell the user to review and tap Confirm." });
  });
  add("wallet_propose_trade", "Show a confirmation card to buy or sell a crypto asset or tokenized stock (CoinGecko id, e.g. bonk, pepe, apple-xstock) using the network's main coin (SOL, ETH, BNB, POL, AVAX, TON; bitcoin is bought with ETH; toncoin with USDT). Buy amount is in the main coin; sell amount is in the asset. Nothing trades until the user taps Confirm. 0.5% platform fee applies.", { coingecko_id: str, side: { type: "string", enum: ["buy", "sell"] }, amount: { type: "number" }, note: str }, ["coingecko_id", "side", "amount"], async (args) => {
    const { tradeTarget } = await import("@/pages/wallet/walletTokens");
    const input = z.object({ coingecko_id: z.string().regex(/^[a-z0-9-]{1,100}$/), side: z.enum(["buy", "sell"]), amount: z.number().positive(), note: z.string().max(300).optional() }).parse(args);
    const r = await fetch(`https://api.coingecko.com/api/v3/coins/${input.coingecko_id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`);
    if (!r.ok) throw new Error("Asset not found");
    const info = await r.json() as { symbol?: string; platforms?: Record<string, string> };
    const target = tradeTarget(info.platforms, input.coingecko_id);
    if (!target) throw new Error("This asset can't be traded in the wallet ");
    return JSON.stringify({ type: "ceyo.widget", widget: "wallet_approval", data: { id: crypto.randomUUID(), action: "trade", network: target.network, token: target.token, pay: target.pay, paySym: target.paySym, label: target.label, symbol: (info.symbol || "").toUpperCase(), side: input.side, amount: input.amount, note: input.note }, instruction: "Card shown; tell the user to review and tap Confirm." });
  });
  // No update_plan here: runAgentLoop registers the real one (agentLoop.server.ts),
  // which emits agent.plan events. A no-op stub here used to shadow it, because
  // the loop keeps the first registration of a duplicated tool name.
  add("ask_user", "Ask a necessary clarifying question with choices.", { question: str, options: { type: "array", items: str }, allow_free_text: { type: "boolean" } }, ["question"], async () => "Question shown. Wait for the user's answer before further dependent actions.");
  list.push(...extraTools({ db, userId, origin: ctx.origin, conversationId: ctx.conversationId, botId: ctx.botId }));
  list.push(...apifyTools({ db, userId, signal: ctx.signal }));
  return list;
}
