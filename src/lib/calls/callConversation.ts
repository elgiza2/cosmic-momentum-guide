import type { CallTurn } from "@/lib/livekit/livekitCall";
export function hasCallConversation(turns: CallTurn[]) { return turns.some(t => t.role === "user" && t.text.trim()); }