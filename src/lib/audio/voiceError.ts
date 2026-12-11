/** Replace only the internal LiveKit quota notice; never conceal a failed operation. */
export const LIVEKIT_QUOTA_MESSAGE = "LiveKit voice quota reached. Try again later.";
export function voiceErrorMessage(message: unknown): string {
  if (typeof message !== "string" || !message.trim()) return "Voice service unavailable";
  if (message.trim() === "LiveKit voice quota reached. Check your LiveKit account.") {
    return LIVEKIT_QUOTA_MESSAGE;
  }
  return message;
}
