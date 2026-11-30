/** Identical text is not evidence that an optimistic message was saved. */
export function isPendingMessageConfirmed(turns: readonly { type: string; id: string; messageId?: string }[], id: string): boolean {
  return turns.some((turn) => turn.type === "user" && (turn.messageId || turn.id) === id);
}