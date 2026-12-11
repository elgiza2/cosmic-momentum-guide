/**
 * Side-effect classification + fingerprints for background-job slices.
 *
 * A long background task runs in slices across scheduler ticks and resumes
 * from a checkpoint after any interruption. Resume is only safe if an
 * external action that already happened (a sent message, a purchase, a
 * published page) is never repeated: before an effectful tool runs, the
 * job records its fingerprint in `agent_job_effects` (started), then marks
 * it done with the result. On resume, a repeated call with a done
 * fingerprint returns the recorded result instead of executing again, and
 * a started-but-unknown fingerprint pauses the job for the user instead of
 * guessing whether the action happened.
 *
 * Classification is an allowlist: known read-only tools run freely, and
 * everything else — including tools added later — is treated as effectful
 * until someone proves it read-only. A few tools decide by arguments
 * (browser read/look, http_request GET, read-only integration actions).
 */
import { isReadOnlyAction } from "./integrationPolicy";

/** Tools that only read: safe to repeat after any interruption. */
const READ_ONLY_TOOLS = new Set([
  // Loop built-ins and discovery
  "web_search", "news_search", "read_url", "find_tools", "find_skills", "load_skill",
  "search_documents", "search_stock_media", "grep_code", "code_outline",
  // Workspace reads
  "list_memories", "read_file", "read_vault", "find_person", "list_routines",
  "list_my_bots", "calculate", "wallet_overview", "read_telegram_messages",
  "list_connected_accounts", "find_integration_tools",
  // Pairing codes expire on their own; a fresh code is the correct repeat.
  "my_telegram_link", "my_channel_code", "routine_trigger_link",
  // Handoffs/cards with no external effect of their own (the loop pauses).
  "ask_user", "update_plan",
  // Catalogue lookups (dispatch_webhook is the effectful exception)
  "github_repo", "github_search", "package_info", "stackoverflow_search",
  "arxiv_search", "hacker_news", "mermaid_diagram", "dictionary", "country_info",
  "public_holidays", "web_archive", "ip_lookup", "dns_lookup", "book_search",
  "air_quality", "deep_research",
  // Extra keyless lookups
  "weather", "wikipedia", "crypto_price", "exchange_rate", "current_time",
  "news_feed", "qr_code",
  // Apify discovery/status/results; apify_run spends money and stays effectful.
  "apify_search", "apify_actor_details", "apify_status", "apify_results",
]);

/** True when repeating this call could repeat an external side effect. */
export function isEffectfulTool(name: string, args: unknown): boolean {
  if (READ_ONLY_TOOLS.has(name)) return false;
  const a = (args && typeof args === "object" ? args : {}) as Record<string, unknown>;
  if (name === "browser") {
    // Observing the page is repeatable; acting on it is not.
    return a.action !== "read" && a.action !== "look";
  }
  if (name === "http_request") {
    const method = typeof a.method === "string" ? a.method.toUpperCase() : "GET";
    return method !== "GET" && method !== "HEAD";
  }
  if (name === "request_integration_action") {
    // Read-only Composio actions (fetch/get/list/search) execute without an
    // approval card and change nothing; sends/changes/deletes are effects.
    const slug = typeof a.tool_slug === "string" ? a.tool_slug : "";
    return !(slug && isReadOnlyAction(slug));
  }
  return true;
}

/** Deterministic JSON: object keys sorted at every depth, undefined dropped. */
export function canonicalArgs(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalArgs).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalArgs(v)}`).join(",")}}`;
}

/**
 * Stable fingerprint of one tool call within a job. SHA-256 where the
 * runtime offers it (Worker + Node both do); the FNV-1a fallback only
 * guards exotic runtimes and still separates distinct calls in practice.
 */
export async function fingerprintToolCall(name: string, args: unknown): Promise<string> {
  const input = `${name}\n${canonicalArgs(args ?? {})}`;
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < input.length; i++) {
      h1 = Math.imul(h1 ^ input.charCodeAt(i), 0x01000193) >>> 0;
      h2 = Math.imul(h2 + input.charCodeAt(i), 0x85ebca6b) >>> 0;
    }
    return `fnv-${h1.toString(16)}-${h2.toString(16)}-${input.length}`;
  }
}
