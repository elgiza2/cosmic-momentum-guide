import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("livekit-client", () => {
  class FakeRoom {
    static last: FakeRoom | undefined;
    localParticipant = { setMicrophoneEnabled: vi.fn().mockResolvedValue(undefined) };
    connected = false;
    disconnected = false;
    handlers: Record<string, Function[]> = {};
    constructor() { FakeRoom.last = this; }
    on(event: string, cb: Function) { (this.handlers[event] ??= []).push(cb); }
    off(event: string, cb: Function) { this.handlers[event] = (this.handlers[event] || []).filter((f) => f !== cb); }
    async connect() {
      this.connected = true;
      const track = { kind: "audio", mediaStreamTrack: { id: "agent-track", stop: () => {} }, attach: () => ({ play: async () => {} }) };
      for (const cb of this.handlers["trackSubscribed"] || []) cb(track, {}, { isLocal: false });
    }
    async disconnect() { this.disconnected = true; }
    emitData(payload: Uint8Array, topic: string) {
      for (const cb of this.handlers["dataReceived"] || []) cb(payload, {}, {}, topic);
    }
  }
  return {
    Room: FakeRoom,
    RoomEvent: { TrackSubscribed: "trackSubscribed", TrackUnsubscribed: "trackUnsubscribed", DataReceived: "dataReceived", Disconnected: "disconnected" },
    Track: { Kind: { Audio: "audio", Video: "video" } },
  };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: { access_token: "test-only" } } }) } },
}));

vi.mock("@/lib/audio/voiceClient", () => ({
  sharedAudioContext: () => ({
    state: "running",
    destination: {},
    resume: async () => {},
    createAnalyser: () => ({ fftSize: 512, connect() {}, disconnect() {}, getByteTimeDomainData(arr: Uint8Array) { arr.fill(128); } }),
    createMediaStreamSource: () => ({ connect() {}, disconnect() {} }),
  }),
}));

import { Room } from "livekit-client";
import { startLivekitCall } from "./livekitCall";

afterEach(() => { vi.unstubAllGlobals(); });

const baseOpts = {
  voiceId: "a0e99841-438c-4a64-b679-ae501e7d6091",
  language: "ar",
  agentName: "Layla",
  agentPrompt: "Be kind.",
  onPhase: () => {},
  onError: () => {},
};

describe("startLivekitCall", () => {
  it("joins the room from the token endpoint and returns a call handle", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ url: "wss://test.livekit.cloud", token: "test-token", room: "ceyo-call-1" }));
    vi.stubGlobal("fetch", fetchMock);
    // jsdom has no MediaStream; the call wraps the agent track in one.
    vi.stubGlobal("MediaStream", class FakeMediaStream {
      tracks: unknown[];
      constructor(tracks: unknown[] = []) { this.tracks = tracks; }
      getTracks() { return this.tracks; }
    });
    Object.defineProperty(globalThis.navigator, "mediaDevices", { value: { getUserMedia: async () => ({}) }, configurable: true });
    const turns: unknown[] = [];
    const call = await startLivekitCall({ ...baseOpts, onTurn: (t) => turns.push(t) });
    expect(fetchMock).toHaveBeenCalledWith("/api/livekit-call", expect.objectContaining({ method: "POST" }));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ agentName: "Layla", language: "ar" });
    expect(call.level()).toBe(0);
    call.setMuted(true);
    const room = (Room as unknown as { last: { localParticipant: { setMicrophoneEnabled: ReturnType<typeof vi.fn> }; disconnected: boolean; emitData: (p: Uint8Array, t: string) => void } }).last;
    expect(room.localParticipant.setMicrophoneEnabled).toHaveBeenCalledWith(false);
    room.emitData(new TextEncoder().encode(JSON.stringify({ role: "assistant", text: "أهلا" })), "ceyo-turns");
    expect(turns).toEqual([{ role: "assistant", text: "أهلا" }]);
    call.interrupt();
    call.end();
    expect(room.disconnected).toBe(true);
  });

  it("rejects when the token endpoint fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "LiveKit voice is not connected" }, { status: 503 })));
    Object.defineProperty(globalThis.navigator, "mediaDevices", { value: { getUserMedia: async () => ({}) }, configurable: true });
    await expect(startLivekitCall(baseOpts)).rejects.toThrow("LiveKit voice is not connected");
  });
});
