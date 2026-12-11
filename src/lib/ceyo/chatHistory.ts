/** Turns stored `[[speaker: Name]]` markers into plain "Name: …" labels so a group
 *  member can tell which teammate wrote each part of an earlier reply. */
export function labelSpeakers(text: string) {
  return text.replace(/\[\[speaker:\s*([^\]]*?)\s*\]\]\s*/g, (_m, name: string) => `${name.trim() || "Teammate"}: `).trim();
}

/** Storage/display speaker markers must never become model instructions.
 *  In group chats (`speakerLabels`) they become plain name labels instead of being dropped.
 *  The newest user message keeps its attached photos as image parts so the model can see them. */
/** A stored handoff result carries the live browser URL for the UI card;
 *  it is a session secret and must never re-enter the model's context via
 *  an interrupted-run resume. */
export function stripLiveBrowserUrl(result: string): string {
  if (!result.includes("browser_handoff")) return result;
  try {
    const parsed = JSON.parse(result);
    if (!parsed || typeof parsed !== "object" || parsed.widget !== "browser_handoff") return result;
    const { url: _top, data, ...rest } = parsed;
    const { url: _live, ...safeData } = (data ?? {}) as Record<string, unknown>;
    return JSON.stringify({ ...rest, data: safeData });
  } catch { return result; }
}

/** What an interrupted attempt already did (its text and tool results), so a resumed reply continues instead of starting over. */
export function interruptedProgress(transcript: unknown): string {
  if (!Array.isArray(transcript)) return "";
  const lines: string[] = [];
  for (const e of transcript as { type?: string; parts?: { text?: string }[]; part?: { tool_name?: string; result?: string; status?: string } }[]) {
    if (e?.type === "agent.message") { const t = (e.parts || []).map((p) => p?.text || "").join("").trim(); if (t) lines.push(t.slice(0, 1200)); }
    else if (e?.type === "agent.tool_result" && e.part?.tool_name) lines.push(`[${e.part.tool_name} ${e.part.status || "ok"}] ${stripLiveBrowserUrl(String(e.part.result || "")).slice(0, 600)}`);
  }
  const text = lines.join("\n").slice(-6000);
  return text ? `[My previous attempt was cut off. Progress so far:]\n${text}` : "";
}

export function normalizeChatHistory(rows: { role: string; content: string; metadata?: unknown }[], opts: { speakerLabels?: boolean } = {}) {
  rows = rows.map((row) => {
    const meta = row.metadata as { interrupted?: boolean; transcript?: unknown } | null;
    if (row.role !== "assistant" || !meta?.interrupted) return row;
    const progress = interruptedProgress(meta.transcript);
    return progress ? { ...row, content: progress, metadata: { ...meta, incomplete: false } } : row;
  });
  const list = [...rows].reverse().filter((row) => {
    const meta = row.metadata as { incomplete?: boolean } | null;
    return row.content && !meta?.incomplete && ["user", "assistant"].includes(row.role);
  });
  // A resumed reply: the last thing is the cut-off progress, so ask to carry on from it.
  if (list.length && list[list.length - 1].role === "assistant" && (list[list.length - 1].metadata as { interrupted?: boolean } | null)?.interrupted) {
    list.push({ role: "user", content: "Continue the task from where it stopped. Don't repeat finished steps.", metadata: null });
  }
  const lastUser = list.map((r) => r.role).lastIndexOf("user");
  return list.map((row, i) => {
    const actionResult = (row.metadata as { action_result?: unknown } | null)?.action_result;
    if (row.role === "assistant" && typeof actionResult === "string") return { role: row.role, content: `${row.content}\nResult: ${actionResult}`, metadata: row.metadata };
    if (row.role === "assistant") return { role: row.role, content: opts.speakerLabels ? labelSpeakers(row.content) : row.content.replace(/\[\[speaker:[^\]]*\]\]/g, "").trim(), metadata: row.metadata };
    const images = (row.metadata as { images?: unknown } | null)?.images;
    const pics = Array.isArray(images) ? images.filter((u): u is string => typeof u === "string" && /^(data:image\/|https:)/.test(u)).slice(0, 4) : [];
    if (i === lastUser && pics.length) return { role: row.role, content: [{ type: "text", text: row.content }, ...pics.map((url) => ({ type: "image_url", image_url: { url } }))] as unknown as string, metadata: row.metadata };
    return { role: row.role, content: pics.length ? `${row.content}\n[${pics.length} photo(s) attached earlier]` : row.content, metadata: row.metadata };
  });
}
