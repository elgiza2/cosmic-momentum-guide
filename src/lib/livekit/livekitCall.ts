/**
 * @doc Live voice call over LiveKit (rooms + LiveKit Agents).
 * The server mints a short-lived token with the agent dispatch embedded; the
 * browser joins the room, publishes the mic, and plays the agent's audio track
 * through an AnalyserNode (drives the FloatingVoice ring). Barge-in is
 * server-side: the agent stops when the user speaks. Nothing is written to the
 * chat conversation.
 */
import { Room, RoomEvent, Track } from "livekit-client";
import { supabase } from "@/integrations/supabase/client";
import { sharedAudioContext } from "@/lib/audio/voiceClient";

export type CallPhase = "connecting" | "listening" | "thinking" | "speaking";
export type CallTurn = { role: "user" | "assistant"; text: string };

export interface RealtimeCallOptions {
  voiceId: string;
  language: string;
  agentName: string;
  agentPrompt: string;
  /** Set when the bot placed the call: it speaks first and explains why. */
  reason?: string;
  onPhase: (phase: CallPhase) => void;
  onError: (message: string) => void;
  onTurn?: (turn: CallTurn) => void;
}

export interface RealtimeCall {
  setMuted: (muted: boolean) => void;
  interrupt: () => void;
  end: () => void;
  resumeAudio: () => Promise<boolean>;
  /** 0..1 loudness of the bot's voice right now. */
  level: () => number;
}

export type LiveCallOptions = RealtimeCallOptions & { signal?: AbortSignal };

const AGENT_JOIN_TIMEOUT_MS = 20_000;
const CONNECT_TIMEOUT_MS = 15_000;

function withTimeout<T>(work: Promise<T>, ms: number, message: string, signal?: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (signal?.aborted) { reject(signal.reason); return; }
    const timer = setTimeout(() => reject(new Error(message)), ms);
    const onAbort = () => { clearTimeout(timer); reject(signal?.reason); };
    signal?.addEventListener("abort", onAbort, { once: true });
    work.then(
      (v) => { clearTimeout(timer); signal?.removeEventListener("abort", onAbort); resolve(v); },
      (e) => { clearTimeout(timer); signal?.removeEventListener("abort", onAbort); reject(e); },
    );
  });
}

export async function startLivekitCall(opts: LiveCallOptions): Promise<RealtimeCall> {
  const ctx = sharedAudioContext();
  if (!ctx) throw new Error("Audio is unavailable in this browser.");
  // resume() never settles without a user gesture on some mobile browsers: never block the call on it.
  void ctx.resume().catch(() => {});
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone is unavailable in this browser.");
  const meter: AnalyserNode | null = typeof ctx.createAnalyser === "function" ? ctx.createAnalyser() : null;
  if (meter) { meter.fftSize = 512; meter.connect(ctx.destination); }
  const meterData = new Uint8Array(512);

  let ended = false;
  let phase: CallPhase = "connecting";
  const setPhase = (p: CallPhase) => { phase = p; if (!ended) opts.onPhase(p); };
  const fail = (m: string) => { if (!ended) opts.onError(m); };
  setPhase("connecting");

  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Please sign in");
  const res = await fetch("/api/livekit-call", {
    method: "POST",
    signal: opts.signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
    body: JSON.stringify({
      agentName: opts.agentName,
      agentPrompt: opts.agentPrompt,
      reason: opts.reason || "",
      voiceId: opts.voiceId,
      language: opts.language,
    }),
  });
  const body = await res.json().catch(() => ({})) as { url?: string; token?: string; error?: string };
  if (!res.ok || !body.url || !body.token) throw new Error(body.error || "Voice service unavailable. Please retry.");

  const room = new Room({ adaptiveStream: true, dynacast: true });
  let agentSource: MediaStreamAudioSourceNode | null = null;
  let agentStream: MediaStream | null = null;
  let agentTrack: Track | null = null;
  let joinTimer: ReturnType<typeof setTimeout> | undefined;

  const attachAgentTrack = (track: Track) => {
    agentTrack = track;
    const stream = new MediaStream([track.mediaStreamTrack]);
    agentStream = stream;
    try {
      agentSource = ctx.createMediaStreamSource(stream);
      agentSource.connect(meter ?? ctx.destination);
    } catch {
      // Fallback: let the track play through its own element.
      const el = track.attach();
      el.play().catch(() => {});
    }
    setPhase("listening");
  };

  const onTrackSubscribed = (track: Track, _publication: unknown, participant: { isLocal: boolean }) => {
    if (participant.isLocal || track.kind !== Track.Kind.Audio || agentTrack) return;
    attachAgentTrack(track);
  };
  const onTrackUnsubscribed = (track: Track) => {
    if (track !== agentTrack) return;
    try { agentSource?.disconnect(); } catch { /* gone */ }
    agentSource = null; agentTrack = null; agentStream = null;
  };
  const onData = (payload: Uint8Array, _participant: unknown, _kind: unknown, topic?: string) => {
    if (topic !== "ceyo-turns" || ended) return;
    try {
      const turn = JSON.parse(new TextDecoder().decode(payload)) as CallTurn;
      if ((turn.role === "user" || turn.role === "assistant") && turn.text?.trim()) opts.onTurn?.(turn);
    } catch { /* ignore a bad packet */ }
  };
  room.on(RoomEvent.TrackSubscribed, onTrackSubscribed);
  room.on(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);
  room.on(RoomEvent.DataReceived, onData);
  room.on(RoomEvent.Disconnected, () => { if (!ended) fail("Call connection dropped. Try again."); });

  await withTimeout(room.connect(body.url, body.token), CONNECT_TIMEOUT_MS, "Call connection timed out. Please retry.", opts.signal);

  // The agent joins on dispatch; wait for its audio before calling the call live.
  await withTimeout(
    new Promise<void>((resolve, reject) => {
      if (agentTrack) { resolve(); return; }
      const check = setInterval(() => { if (agentTrack) { clearInterval(check); clearTimeout(joinTimer); resolve(); } }, 200);
      joinTimer = setTimeout(() => { clearInterval(check); reject(new Error("Voice agent did not join. Please retry.")); }, AGENT_JOIN_TIMEOUT_MS);
      opts.signal?.addEventListener("abort", () => { clearInterval(check); clearTimeout(joinTimer); reject(opts.signal?.reason); }, { once: true });
    }),
    AGENT_JOIN_TIMEOUT_MS + 1000,
    "Voice agent did not join. Please retry.",
    opts.signal,
  );

  await room.localParticipant.setMicrophoneEnabled(true);

  // Speaking phase follows the agent's real loudness (the FloatingVoice ring polls level()).
  let speaking = false;
  const phaseTimer = setInterval(() => {
    if (ended) return;
    const l = level();
    if (l > 0.03 && !speaking) { speaking = true; setPhase("speaking"); }
    else if (l <= 0.03 && speaking) { speaking = false; setPhase("listening"); }
  }, 150);

  const level = () => {
    if (!meter || !agentTrack) return 0;
    meter.getByteTimeDomainData(meterData);
    let sum = 0;
    for (const v of meterData) { const d = (v - 128) / 128; sum += d * d; }
    return Math.min(1, Math.sqrt(sum / meterData.length) * 4);
  };

  const end = () => {
    if (ended) return;
    ended = true;
    clearInterval(phaseTimer);
    clearTimeout(joinTimer);
    room.off(RoomEvent.TrackSubscribed, onTrackSubscribed);
    room.off(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);
    room.off(RoomEvent.DataReceived, onData);
    try { agentSource?.disconnect(); } catch { /* gone */ }
    try { meter?.disconnect(); } catch { /* gone */ }
    agentStream?.getTracks().forEach((t) => t.stop());
    void room.disconnect();
  };
  opts.signal?.addEventListener("abort", end, { once: true });

  return {
    async resumeAudio() {
      if (ended) return false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        // A WebView's resume() may never settle without a gesture: never hang the caller.
        await Promise.race([ctx.resume(), new Promise<void>((r) => { timer = setTimeout(r, 3000); })]);
        return !ended && ctx.state === "running";
      } catch { return false; } finally { clearTimeout(timer); }
    },
    level,
    setMuted(next) { void room.localParticipant.setMicrophoneEnabled(!next).catch(() => {}); },
    interrupt() {
      // Barge-in is server-side: the agent stops when it hears the user speak.
      // Locally, just return to listening so the UI follows the user cutting in.
      speaking = false;
      setPhase("listening");
    },
    end,
  };
}
