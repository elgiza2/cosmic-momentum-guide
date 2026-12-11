import { fetchPublic, publicBrowserUrl } from "@/lib/computer/browserRules";

/**
 * Approval gate for consequential site actions (browser send/buy/delete,
 * non-GET http_request, dispatch_webhook), built on the same
 * agent_action_requests + single-claim approval card as Composio
 * integrations. The stored payload executes exactly once, only after the
 * user taps Allow; "Always allow" is per site host and lives in
 * server-written auth app_metadata.auto_approve_sites, so the browser can
 * never grant itself approvals.
 */
export type SiteActionKind = "browser" | "http" | "webhook";
export const SITE_ACTION_SLUGS: Record<SiteActionKind, string> = {
  browser: "CEYO_BROWSER_ACTION",
  http: "CEYO_HTTP_REQUEST",
  webhook: "CEYO_DISPATCH_WEBHOOK",
};
export function isSiteActionSlug(slug: string): boolean {
  return Object.values(SITE_ACTION_SLUGS).includes(slug);
}
export function hostOf(rawUrl: string): string | null {
  try { return new URL(publicBrowserUrl(rawUrl)).hostname.toLowerCase().replace(/^www\./, ""); } catch { return null; }
}
/** Always-allow matching ignores a leading www. on either side. */
export const normalizeHost = (host: string) => host.toLowerCase().replace(/^www\./, "");

type GateInput = {
  userId: string;
  conversationId?: string | null;
  botId?: string | null;
  kind: SiteActionKind;
  host: string;
  summary: string;
  payload: Record<string, unknown>;
};

/**
 * Returns null when the action may run now (user set Always allow for this
 * site), otherwise the approval-card widget JSON the tool must return
 * instead of executing. Without a conversation there is nowhere to show
 * the card, so the action is refused with directions to the app.
 */
export async function gateSiteAction(input: GateInput): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: me } = await supabaseAdmin.auth.admin.getUserById(input.userId).catch(() => ({ data: { user: null } }));
  const host = normalizeHost(input.host);
  const always = Array.isArray(me?.user?.app_metadata?.auto_approve_sites)
    && me.user.app_metadata.auto_approve_sites.map((h: string) => normalizeHost(String(h))).includes(host);
  if (always) return null;
  if (!input.conversationId) {
    return JSON.stringify({
      approval_required: true, executed: false,
      instruction: `This action on ${input.host} needs the user's approval, and approval cards only work inside the Ceyo app. Do not perform it here. Tell the user, in their language, to open the Ceyo app chat and ask there so they can approve it.`,
    });
  }
  const stored = { kind: input.kind, host, botId: input.botId ?? null, summary: input.summary, payload: input.payload };
  // Dedupe: asking again before deciding re-shows the same pending card
  // instead of stacking a second executable copy of the same action.
  const { data: existing } = await supabaseAdmin.from("agent_action_requests")
    .select("id,arguments").eq("user_id", input.userId).eq("conversation_id", input.conversationId)
    .eq("tool_slug", SITE_ACTION_SLUGS[input.kind]).eq("status", "pending")
    .order("created_at", { ascending: false }).limit(5);
  const duplicate = (existing ?? []).find((row: { arguments: unknown }) => JSON.stringify(row.arguments) === JSON.stringify(stored));
  if (duplicate) {
    return JSON.stringify({
      type: "ceyo.widget", widget: "action_approval",
      data: { id: duplicate.id, app: host, host, kind: input.kind, action: input.summary, description: input.summary },
      instruction: "An approval card for this exact action is already shown to the user. Stop and wait for their decision; do not repeat or work around this action.",
    });
  }
  const { data: request, error } = await supabaseAdmin.from("agent_action_requests").insert({
    user_id: input.userId,
    conversation_id: input.conversationId,
    account_id: host,
    tool_slug: SITE_ACTION_SLUGS[input.kind],
    arguments: stored as never,
  }).select("id").single();
  if (error || !request) throw new Error("Approval request could not be saved; the action was not performed.");
  // The widget carries only the summary — never the payload (headers/body
  // may hold credentials the model supplied; they stay in the DB row).
  return JSON.stringify({
    type: "ceyo.widget", widget: "action_approval",
    data: { id: request.id, app: host, host, kind: input.kind, action: input.summary, description: input.summary },
    instruction: "An approval card is shown to the user. Stop and wait for their decision; do not repeat or work around this action. When they approve, it runs exactly as stored and you continue from the result.",
  });
}

const clip = (s: string, n = 15000) => (s.length > n ? `${s.slice(0, n)}\n…[truncated]` : s);

/** Executes one stored http_request payload through the SSRF-guarded fetch. */
export async function executeHttpRequest(payload: Record<string, unknown>): Promise<string> {
  const method = String(payload.method || "GET").toUpperCase();
  const headers: Record<string, string> = { ...(payload.headers as Record<string, string> | undefined) };
  let body: string | undefined;
  if (payload.body !== undefined && method !== "GET") {
    body = typeof payload.body === "string" ? payload.body : JSON.stringify(payload.body);
    if (typeof payload.body !== "string" && !Object.keys(headers).some((h) => h.toLowerCase() === "content-type")) headers["Content-Type"] = "application/json";
  }
  const r = await fetchPublic(String(payload.url), { method, headers, body });
  return JSON.stringify({ status: r.status, ok: r.ok, content_type: r.headers.get("content-type"), body: clip(await r.text()) });
}

/** Executes one stored dispatch_webhook payload through the SSRF-guarded fetch. */
export async function executeWebhook(payload: Record<string, unknown>): Promise<string> {
  const r = await fetchPublic(String(payload.url), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload.payload ?? {}),
  });
  return JSON.stringify({ status: r.status, ok: r.ok, body: clip(await r.text(), 2000) });
}

/**
 * Runs an approved site action exactly as stored. Called only from the
 * approval endpoint after its single-claim transition to "running".
 */
export async function executeApprovedSiteAction(userId: string, pending: { tool_slug: string; arguments: unknown }): Promise<unknown> {
  const args = (pending.arguments ?? {}) as { kind?: SiteActionKind; botId?: string | null; payload?: Record<string, unknown> };
  const payload = args.payload ?? {};
  if (args.kind === "http") return { result: await executeHttpRequest(payload) };
  if (args.kind === "webhook") return { result: await executeWebhook(payload) };
  if (args.kind === "browser") {
    if (!args.botId) throw new Error("Browser action has no bot");
    const { createBotBrowser } = await import("@/lib/computer/browser.server");
    const browser = createBotBrowser(userId, args.botId);
    try {
      // Direct run: the approval card was the gate, so no second gate here.
      return { result: await browser.run(payload) };
    } finally {
      await browser.close().catch(() => undefined);
    }
  }
  throw new Error("Unknown approved action");
}
