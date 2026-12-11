/** @doc Server-only Nimble (nimbleway.com) web search + page extract core.
 *  Replaces You.com search and the Jina reader (owner order 2026-12-11).
 *  Keys come from the `provider_api_keys` pool (provider "nimble", filled by
 *  the owner-only Telegram bot) with the NIMBLE_API_KEY env var as fallback.
 *  Fail-soft by design: no key configured, a Nimble error, or an empty
 *  result all return null so callers fall back to the keyless search /
 *  raw fetch paths and nothing breaks before the key is added. Only
 *  successful Nimble requests are billed. */
import { getProviderKeyChoice, isKeyFailure, markProviderKeyFailed, markProviderKeyOk } from "@/lib/keys/providerKey.server";
import type { WebSearchResult } from "./webSearchCore.server";

const NIMBLE_BASE = "https://sdk.nimbleway.com";

export interface NimbleSearchOptions {
  /** Nimble focus mode; "news" for headlines. Focus modes require lite depth. */
  focus?: string;
  /** hour | day | week | month | year */
  timeRange?: string;
  timeoutMs?: number;
  maxKeyAttempts?: number;
}

async function nimblePost(path: string, body: Record<string, unknown>, timeoutMs: number, maxKeyAttempts: number): Promise<any | null> {
  const tried: string[] = [];
  for (let attempt = 0; attempt < maxKeyAttempts; attempt += 1) {
    let choice: { id: string; key: string } | null = null;
    try {
      choice = await getProviderKeyChoice("nimble", tried);
    } catch {
      return null;
    }
    if (!choice?.key) return null;
    tried.push(choice.key);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(`${NIMBLE_BASE}${path}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${choice.key}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const text = await resp.text();
      if (!resp.ok) {
        if (isKeyFailure(resp.status)) {
          await markProviderKeyFailed("nimble", choice.key, resp.status, text.slice(0, 200)).catch(() => undefined);
          continue;
        }
        return null;
      }
      let json: any = null;
      try {
        json = JSON.parse(text);
      } catch {
        return null;
      }
      await markProviderKeyOk("nimble", choice.key).catch(() => undefined);
      return json;
    } catch {
      // Timeout / network: another key will not fix it, let the caller fall back.
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/** Maps a Nimble search payload to the shared result shape; exported for tests. */
export function mapNimbleSearchResults(payload: any): WebSearchResult[] {
  const items: any[] = Array.isArray(payload?.results) ? payload.results : [];
  const out: WebSearchResult[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const url = String(item?.url || item?.link || "");
    if (!/^https?:\/\//.test(url) || seen.has(url)) continue;
    seen.add(url);
    const snippet = String(item?.description || item?.snippet || item?.content || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 900);
    out.push({
      title: String(item?.title || url).replace(/\s+/g, " ").trim().slice(0, 220),
      url,
      snippet,
    });
  }
  return out;
}

/**
 * Nimble web search (lite depth: title/url/snippet, cheapest tier).
 * Returns null when no key is configured or Nimble fails/returns nothing,
 * so the caller can fall back to the keyless sources.
 */
export async function nimbleSearch(
  query: string,
  count = 8,
  offset = 0,
  opts: NimbleSearchOptions = {},
): Promise<WebSearchResult[] | null> {
  const trimmed = (query || "").trim();
  if (!trimmed) return null;
  const want = Math.min(Math.max(count + Math.max(offset, 0), 1), 100);
  const body: Record<string, unknown> = {
    query: trimmed,
    search_depth: "lite",
    max_results: want,
  };
  if (opts.focus) body.focus = opts.focus;
  if (opts.timeRange) body.time_range = opts.timeRange;
  const payload = await nimblePost("/v2/search", body, opts.timeoutMs ?? 15_000, opts.maxKeyAttempts ?? 2);
  if (!payload) return null;
  const results = mapNimbleSearchResults(payload).slice(Math.max(offset, 0), Math.max(offset, 0) + count);
  return results.length ? results : null;
}

/**
 * Nimble page extract as Markdown (JS rendering on). The caller must have
 * SSRF-validated the URL first. Returns null on no key / error / thin text.
 */
export async function nimbleExtract(
  url: string,
  opts: { timeoutMs?: number; maxKeyAttempts?: number } = {},
): Promise<{ title: string; text: string } | null> {
  const payload = await nimblePost(
    "/v2/extract",
    { url, render: true, formats: ["markdown"] },
    opts.timeoutMs ?? 22_000,
    opts.maxKeyAttempts ?? 2,
  );
  const markdown = String(payload?.data?.markdown || payload?.markdown || "").trim();
  if (markdown.length <= 400) return null;
  const text = markdown.replace(/\n{3,}/g, "\n\n").trim();
  const title =
    text.match(/^Title:\s*(.+)$/m)?.[1]?.trim() ||
    text.match(/^#\s+(.+)$/m)?.[1]?.trim() ||
    "";
  return { title: title.slice(0, 200), text };
}
