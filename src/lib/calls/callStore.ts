/** @doc App-wide call state: one active voice/video call and one ringing incoming call from a bot. */
import { useSyncExternalStore } from "react";
import type { AgentInfo } from "@/lib/agentsky/client";

export type CallKind = "voice" | "video";
export type ActiveCall = { key: string; kind: CallKind; agent: AgentInfo; agentIds: string[]; reason?: string; callId?: string; conversationId?: string | null };
export type IncomingCall = { callId: string; kind: CallKind; agent: AgentInfo; reason: string; conversationId?: string | null };

type State = { active: ActiveCall | null; incoming: IncomingCall | null; minimized: boolean; mountedKey: string | null };
let state: State = { active: null, incoming: null, minimized: false, mountedKey: null };
const subs = new Set<() => void>();
const settled = new Set<string>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };

/**
 * A call whose screen never mounted is dead: the CallHost chunk failed to
 * load (or its render threw) and the error boundary swallowed it, so the
 * active call sits in the store with nothing on screen and every later tap
 * no-ops. `startedAt` records when the call was accepted; `mountedKey` is
 * set by ActiveCallScreen on mount and cleared on unmount, so `start` can
 * tell a still-loading call (leave it alone) from a stale one (replace it so
 * a retry tap recovers). The stale window is generous on purpose: the chunk
 * load itself can take most of it on a slow connection.
 */
const startedAt = new Map<string, number>();
const STALE_ACTIVE_MS = 20_000;

export const calls = {
  /** A second tap while a call is open just brings it back instead of starting an overlapping call. */
  start(c: Omit<ActiveCall, "key">) {
    const current = state.active;
    if (current) {
      const stale = state.mountedKey !== current.key
        && Date.now() - (startedAt.get(current.key) ?? Date.now()) > STALE_ACTIVE_MS;
      if (!stale) { if (state.minimized) set({ minimized: false }); return; }
      // Stale: its screen never mounted and the load window is long past.
      // Drop it so this tap starts a fresh call with a new key.
      startedAt.delete(current.key);
    }
    const key = crypto.randomUUID();
    startedAt.set(key, Date.now());
    set({ active: { ...c, key }, minimized: false });
  },
  end() { const key = state.active?.key; if (key) startedAt.delete(key); set({ active: null, minimized: false, mountedKey: null }); },
  /** Called by ActiveCallScreen on mount: the call screen is actually on screen. */
  markMounted(key: string) { if (state.mountedKey !== key) set({ mountedKey: key }); },
  /** Called by ActiveCallScreen on unmount (e.g. the error boundary caught a render failure). */
  unmarkMounted(key: string) { if (state.mountedKey === key) set({ mountedKey: null }); },
  minimize(minimized: boolean) { set({ minimized }); },
  ring(c: IncomingCall) { if (!settled.has(c.callId) && !state.active && !state.incoming) set({ incoming: c }); },
  settle(callId: string) { settled.add(callId); if (state.incoming?.callId === callId) set({ incoming: null }); },
  isSettled(callId: string) { return settled.has(callId); },
  clearIncoming(callId?: string) { if (!callId || state.incoming?.callId === callId) set({ incoming: null }); },
  get: () => state,
};

export function useCalls(): State {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);
}
