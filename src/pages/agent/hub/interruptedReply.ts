/** System notice injected when a live assistant reply is cut off. */
export const INTERRUPTED_REPLY =
  "The reply was interrupted. Send your message again and I'll continue.";

export function isInterruptedReply(text: string | undefined | null): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  return trimmed === INTERRUPTED_REPLY || trimmed.startsWith("The reply was interrupted.");
}
