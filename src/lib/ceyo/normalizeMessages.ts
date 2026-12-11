/**
 * Provider chat templates (Cerebras pool models, CoArena) reject any
 * system-role message that is not the very first message:
 * 400 "System message must be at the beginning" (wrong_api_format).
 *
 * Our assembly legitimately produces several system messages (persona,
 * planning rules, checkpoint summaries spliced into history, resume notes),
 * so every provider request is normalized here, at the choke point:
 * all system contents merge — in original order — into ONE system message
 * at index 0, and every other message keeps its place and shape.
 */

type AnyMessage = { role?: unknown; content?: unknown; [key: string]: unknown };

function systemText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string")
          return (part as { text: string }).text;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  return content == null ? "" : String(content);
}

export function normalizeProviderMessages<T extends AnyMessage>(messages: T[]): T[] {
  if (!Array.isArray(messages) || !messages.length) return messages;
  const systemParts: string[] = [];
  const rest: T[] = [];
  for (const message of messages) {
    if (message && message.role === "system") {
      const text = systemText(message.content).trim();
      if (text) systemParts.push(text);
    } else {
      rest.push(message);
    }
  }
  if (!systemParts.length) return rest;
  // Already a single leading system message: return untouched (prefix-cache friendly).
  if (messages[0]?.role === "system" && systemParts.length === 1 && rest.length === messages.length - 1)
    return messages;
  return [{ role: "system", content: systemParts.join("\n\n") } as T, ...rest];
}

/** Normalize the messages inside a JSON request body string; non-JSON bodies pass through. */
export function normalizeProviderBody(body: string): string {
  try {
    const parsed = JSON.parse(body) as { messages?: unknown };
    if (!parsed || !Array.isArray(parsed.messages)) return body;
    const normalized = normalizeProviderMessages(parsed.messages as AnyMessage[]);
    if (normalized === parsed.messages) return body;
    return JSON.stringify({ ...parsed, messages: normalized });
  } catch {
    return body;
  }
}
