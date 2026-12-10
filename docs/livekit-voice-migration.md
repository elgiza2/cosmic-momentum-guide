# LiveKit voice migration — design

Branch: `fix/livekit-voice` (local worktree copy `ceyo-livekit-worktree`; the source
worktree has no `.git`, so this is a directory branch until it is applied to the real
repo — see "Branch note" below). Date: 2026-12-10. Ordered by Hamza: replace ALL
voice providers in Ceyo (Deepgram Agent, Cartesia STT/TTS, Vapi) with LiveKit.

## 0. Branch note

`~/workspace/ceyo-fix-worktree` has no `.git` directory, so no git branch can be
created there. This migration lives in `~/workspace/ceyo-livekit-worktree/` (a full
copy minus `node_modules`). To land it: apply it to a real checkout of
`elgiza2/cosmic-momentum-guide` on branch `fix/livekit-voice` (diff between the two
directories), then push through github.com in the browser as usual. Nothing in this
branch has been pushed anywhere.

## 1. Audit summary (what existed, live vs dead)

| Path | Provider | Status before | Fate in this branch |
|---|---|---|---|
| `src/lib/audio/liveAgentCall.ts` → `wss://agent.deepgram.com/v1/agent/converse` | Deepgram Voice Agent + Cartesia TTS bytes | **LIVE** — the only call path `CallScreen.tsx` VoiceCall uses | Deleted; replaced by `src/lib/livekit/livekitCall.ts` |
| `src/lib/audio/realtimeCall.ts` → Cartesia STT/TTS websockets + `POST /api/voice-call` `reply` (Cerebras `gpt-oss-120b`) | Cartesia + Cerebras | **DEAD** — no UI calls `startRealtimeCall` (only its `RealtimeCall`/`CallTurn` types are imported) | Deleted; types move to `livekitCall.ts`; `reply` action retired (the agent worker is the reply loop now) |
| `src/lib/audio/vapiCall.ts` (`@vapi-ai/web`, hardcoded public key + assistant id) | Vapi | **DEAD** — no caller; only its test | Deleted; `@vapi-ai/web` removed from `package.json` |
| `src/routes/api/voice-call.ts` actions `agent` / `token` / `reply` | Deepgram grant + Cartesia access-token + Cerebras | **LIVE** (serves `liveAgentCall` + dead `realtimeCall`) | Deleted; replaced by `src/routes/api/livekit-call.ts` |
| `src/lib/audio/cartesia.server.ts` (`GET /voices`, `POST /tts/bytes`) behind `GET/POST /api/voice.ts` | Cartesia REST | **LIVE** — voice catalogue + one-shot speech for `VoiceControls` / `VoiceMessagePlayer` | Deleted; replaced by `src/lib/livekit/speech.server.ts` + `catalogue.ts` behind the same `/api/voice` route (same response shapes) |
| `src/lib/audio/recordingTranscription.server.ts` + `transcribeCore.ts` behind `POST /api/voice-transcribe.ts` and `POST /api/transcribe.ts` | Deepgram `nova-3`, `language=multi` | **LIVE** — voice-note transcription (HubChat composer mic, `HoldToRecord`) | Rewritten on LiveKit Inference STT; same `{ text }` response shape. Client now decodes the recording to 16 kHz mono WAV before upload (see §3.4) |
| `src/lib/audio/voiceover.server.ts` (`POST /tts/sse`, `add_timestamps`) + `src/lib/computer/wordTiming.ts` (`transcribe_words`, Deepgram URL listen) | Cartesia / Deepgram | **LIVE** — agent computer tools `create_voiceover` / `create_full_video` / `transcribe_words` | Rewritten on LiveKit Inference TTS/STT (see §3.5). Word timestamps come from the Inference TTS `add_timestamps` option / STT word timings where the SDK exposes them; if the installed SDK does not expose them, voiceover returns audio with `words: []` and captions are omitted — never estimated |
| `src/lib/audio/agentVoice.ts` (`assignAgentVoices` / `resolveVoice`) + `nativeVoiceIdentity.ts` | Cartesia voice UUIDs stored in `bots.look.voiceSettings` | **LIVE** — voice identity | **KEPT, unchanged in shape.** Cartesia voice UUIDs carry over verbatim: LiveKit Inference TTS accepts them as `cartesia/sonic-3:{voice_id}`. `resolveVoice` gains one fallback: when no stored voice matches the requested language, it falls back to the full catalogue instead of returning `""` |
| `src/components/calls/CallScreen.tsx` VoiceCall + FloatingVoice bubble; `CallHost.tsx` ringing | — | **LIVE** | CallScreen now starts `livekitCall.ts`; FloatingVoice bubble, phases, `level()` ring, follow-up turns unchanged |
| `src/routes/api/video-call.ts` + VideoCall (Anam avatar) | Anam | **LIVE** | **OUT OF SCOPE, untouched.** Hamza said "voice providers"; a video avatar is a separate product decision. LiveKit has no avatar of its own (an Anam LiveKit plugin exists: `@livekit/agents-plugin-anam`) |
| `src/lib/phone/telnyx.server.ts` (`transcription: { model: "deepgram/nova-3" }`) | Telnyx PSTN | **LIVE** | **OUT OF SCOPE, untouched.** That string is Telnyx's own model namespace, not a Ceyo→Deepgram API call. Whether Telnyx should use another transcription model is a separate Telnyx decision |
| `src/lib/keys/providerKey.server.ts` (`cartesia` / `deepgram`) + `src/routes/api/public/telegram-keys.ts` (Deepgram/Cartesia key admin) | — | **LIVE** | `cartesia` / `deepgram` removed from both. LiveKit is **env-only** in this branch (see §2.3) and is not added to the Telegram key admin |
| `src/lib/integrationsCatalog.generated.ts` (Pipedream catalogue entries for `vapi` / `deepgram`) | — | Generated file, not a voice path | Untouched (generated; no voice calls go through it) |

No Supabase edge function touches voice. No DB migration is needed: voice identity
already lives in `bots.look.voiceSettings` (JSONB) and nothing about it changes.

## 2. Design decisions

### 2.1 One provider, one bill: LiveKit Cloud + LiveKit Inference

Every voice operation goes through LiveKit Cloud, authenticated by the LiveKit API
key/secret. STT, LLM and TTS inside the agent all come from **LiveKit Inference**
(model strings, no per-provider keys):

- STT: `deepgram/nova-3`, `language: "multi"` — same model and same multilingual
  behaviour as before (never derive the language from the UI locale).
- LLM: `openai/gpt-4.1-mini` primary, `google/gemini-2.5-flash` fallback via
  `FallbackAdapter` (replaces Deepgram-agent `gpt-4o-mini` and the Cerebras
  `gpt-oss-120b` reply path).
- TTS: `cartesia/sonic-3:{voice_id}` primary, `inworld/inworld-tts-1` fallback —
  the stored Cartesia voice UUIDs keep working, so no bot changes voice.
- Turn detection: `inference.TurnDetector()`; VAD: `inference.VAD()`.
- Barge-in is server-side (agent stops when the user speaks), same as Deepgram's
  `UserStartedSpeaking`. The client's `interrupt()` stops local playback and relies
  on the agent's turn detection (no UI calls `interrupt()` today).

### 2.2 The agent worker is a separate long-running process

LiveKit Agents run as a worker process (`cli.runApp`), not in the serverless app.
New entry: `src/lib/livekit/agent-worker.ts`, agent name `ceyo-voice-agent`,
run with `bun run agent:livekit` (Node ≥ 22.6 type-stripping, erasable TS only).
It reads `LIVEKIT_URL` / `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` from env.
**Deployment is an open decision:** the app deploys serverless (Vercel/Lovable),
so the worker needs an always-on host (a small VPS / Fly.io / LiveKit Cloud
managed agents). It is not deployed by this branch; without a running worker,
calls fail at dispatch with a clear error.

### 2.3 Credentials: env only, never in code, never in the browser

`src/lib/livekit/credentials.server.ts` reads `LIVEKIT_URL`, `LIVEKIT_API_KEY`,
`LIVEKIT_API_SECRET` from server env only. Rationale: the `provider_api_keys`
pool stores one key string per provider, but LiveKit needs a key+secret pair,
and adding pool columns needs a DB migration (Lovable-owned). Follow-up: add a
LiveKit pair to the pool + Telegram key admin once the schema allows it.
The browser never sees the key/secret — it only ever receives a short-lived
LiveKit access token minted server-side.

**Rotation warning:** the LiveKit secret was pasted in chat on 2026-12-10
(before this branch) and must be ROTATED in LiveKit Cloud after wiring. The
pair was verified working that day (ListRooms HTTP 200, project
`ceyo-nqsjurnd.livekit.cloud`); this branch was built and tested with dummy
values only and has never seen the real key/secret.

### 2.4 Token endpoint replaces the Deepgram grant endpoint

`POST /api/livekit-call` (auth + usage gate, same as before):

- Body `{ agentName, agentPrompt, reason, voiceId, language, native? }`. The
  `native` branch reuses the old logic: primary bot from `profiles`, stored
  voice from `bots.look.voiceSettings` via `nativeVoiceIdentity`.
- Language comes from `callLanguage` (recent user messages), same as before.
- Mints an `AccessToken` (livekit-server-sdk v2, `await toJwt()`) with
  `roomConfig = RoomConfiguration({ agents: [RoomAgentDispatch({
  agentName: "ceyo-voice-agent", metadata })] })` — token-embedded dispatch,
  so the agent joins the room when the user does. Metadata carries
  `{ agentName, agentPrompt, reason, voiceId, language }` (JSON); the worker
  reads `ctx.job.metadata` and builds the session from it.
- Room name: `ceyo-call-<userId>-<uuid>`; identity `user-<userId>`; TTL 2h.
- Response: `{ url, token, room, agentName, language }`. The client connects
  with `livekit-client` Room; no Deepgram/Cartesia token ever leaves the server.

### 2.5 Client: same `RealtimeCall` interface, LiveKit transport

`src/lib/livekit/livekitCall.ts` implements the exact old interface
(`setMuted`, `interrupt`, `end`, `resumeAudio`, `level()` 0..1) plus the same
`CallPhase` (`connecting|listening|thinking|speaking`) and `CallTurn` types,
so `CallScreen.tsx`, `callFollowup.ts` and `callConversation.ts` keep working
unchanged apart from the import. Internally: `Room.connect(url, token)`,
mic via `localParticipant.setMicrophoneEnabled(true)`, agent audio via a
remote `AudioTrack` routed through an `AnalyserNode` (drives the
FloatingVoice ring), agent speech state from track attachment/mute events,
turns from agent-published data packets (`{ role, text }` on topic
`ceyo-turns`) and from the agent's transcription events. Call follow-up
(`sendCallFollowup`) is unchanged.

### 2.6 Voice catalogue without a Cartesia account

`GET /api/voice` no longer calls `api.cartesia.ai`. `catalogue.ts` returns:

1. a small curated list of known-good LiveKit Inference voices (Cartesia
   `sonic-3` IDs already used by the app, incl. the old default
   `a0e99841-438c-4a64-b679-ae501e7d6091`), tagged with the languages they can
   speak (Cartesia Sonic voices are multilingual; the tag means "can speak",
   not "native speaker"), and
2. every voice ID already stored in the caller's own bots'
   `voiceSettings.voice` / `autoVoiceId` (read owner-scoped from `bots`).

(2) is load-bearing: `ensureVoiceAssignments` drops a stored voice that is not
in the catalogue and reassigns a new one — including stored IDs guarantees no
bot ever changes voice because of this migration.

### 2.7 File-based STT/TTS go through the Agents SDK plugins, not REST

LiveKit Inference has no documented public REST endpoint for file
transcription/synthesis, so the server uses the SDK plugins in-process:

- One-shot speech (`POST /api/voice`): `new inference.TTS({ model:
  "cartesia/sonic-3", voice, language }).synthesize(text)` → collect
  `AudioFrame`s → encode WAV (same `audio/wav`, 24 kHz response as before).
- Voice notes (`POST /api/voice-transcribe`, `POST /api/transcribe`):
  Inference STT has no batch `recognize()` — it throws — so one-shot audio
  goes through a stream: `stt.stream({ language: "multi" })`, push the
  16 kHz mono `AudioFrame`, `flush()` to finalize, `endInput()`, read the
  transcript events until the stream closes; the last non-empty alternatives
  block is the final text (interims are partial prefixes of it). The browser
  decodes the MediaRecorder blob to 16 kHz mono WAV first
  (`AudioContext.decodeAudioData` + resample in `voiceClient.ts`) because Node
  has no webm/opus decoder and the serverless route has no ffmpeg.
- Voiceover (`synthesizeVoiceover`): same TTS plugin with
  `modelOptions: { add_timestamps: true, speed, emotion }`; WAV + duration +
  word timings as before when the SDK exposes them.
- `transcribe_words` (URL → karaoke captions): the file is downloaded and
  decoded to 16 kHz mono WAV on the agent computer (ffmpeg, already there),
  then recognised with word timings. Sources longer than 60 s of audio are
  rejected with a clear error (base64 round-trip through the computer) — a
  known limitation vs the old Deepgram URL path; trim first.

### 2.8 Native module stays out of the serverless bundle

`@livekit/agents` pulls the native `rtc-node` binding (a `.node` binary)
that rolldown cannot load, and the Nitro server build bundles everything
(`noExternal: true`). The two lazy imports in `speech.server.ts`
(`@livekit/agents`, `@livekit/rtc-node`) therefore carry
`/* @vite-ignore */`, so they stay runtime imports resolved from
`node_modules` on Node hosts (Vercel Nitro / `bun run agent:livekit`). On a
worker without the native layer the import throws inside the existing
try/catch and the voice request fails with a clear 503 — never app boot.
Consequence: file STT/TTS/voiceover need a Node server runtime; live calls
are unaffected (they run through the agent worker). `livekit-server-sdk`
(token minting) is pure JS and bundles normally.

### 2.9 Usage + errors

- `/api/livekit-call` keeps `checkUsageAvailable` (call gating). Per-turn
  charging (old `reply` action) has no server-side hook any more — the worker
  would need to report call duration to a signed endpoint. Follow-up, not
  implemented here.
- Error strings no longer name Cartesia/Deepgram. `voiceErrorMessage` maps the
  LiveKit quota/unavailable notice to "Voice is unavailable right now. Please
  try later." and never hides a failed operation.
- House rules updated in this branch: root `AGENTS.md` voice lines,
  `src/lib/audio/AGENTS.md` (Deepgram transcription → LiveKit Inference;
  Cartesia quota → LiveKit quota), `src/lib/computer/AGENTS.md` (voiceover
  via LiveKit Inference TTS), `src/lib/ceyo/AGENTS.md` (audio ops on LiveKit
  Inference, not Cerebras). The old "keep model calls on Lovable's gateway"
  rule now has an explicit exception for the voice agent: its LLM runs on
  LiveKit Inference by Hamza's order (chat models stay on the gateway).

## 3. What was implemented (this branch)

- `src/lib/livekit/credentials.server.ts` — env credentials, validation, errors.
- `src/lib/livekit/token.server.ts` — pure token minting (AccessToken +
  RoomAgentDispatch); test written with dummy creds (real JWT, claims
  asserted) but NOT run — see section 4.
- `src/lib/livekit/catalogue.ts` — curated + stored-bot-voice catalogue.
- `src/lib/livekit/speech.server.ts` — WAV encode/decode, one-shot TTS,
  file STT (text + words) via the Inference plugins.
- `src/lib/livekit/livekitCall.ts` — browser Room client, `RealtimeCall` parity.
- `src/lib/livekit/agent-worker.ts` — `ceyo-voice-agent` worker
  (`defineAgent` + `cli.runApp`), session built from dispatch metadata.
- `src/routes/api/livekit-call.ts` — token endpoint (replaces `voice-call.ts`).
- Rewrites: `src/routes/api/voice.ts`, `src/routes/api/voice-transcribe.ts`,
  `src/lib/audio/transcribeCore.ts`, `src/lib/audio/voiceover.server.ts`,
  `src/lib/audio/voiceClient.ts` (WAV decode before upload),
  `src/lib/audio/voiceError.ts`, `src/lib/audio/agentVoice.ts` (catalogue
  fallback), `src/lib/computer/wordTiming.ts`, `src/lib/computer/videoTools.ts`
  (key param dropped), `src/lib/ceyo/agentLoop.server.ts` (tool wiring),
  `src/components/calls/CallScreen.tsx` (import only),
  `src/lib/calls/callConversation.ts` (import only),
  `src/routes/api/public/telegram-keys.ts` (Deepgram/Cartesia removed),
  `src/lib/keys/providerKey.server.ts` (`cartesia`/`deepgram` removed).
- Deletions: `liveAgentCall.ts`, `realtimeCall.ts`, `vapiCall.ts`,
  `cartesia.server.ts`, `recordingTranscription.server.ts`,
  `src/routes/api/voice-call.ts`, their tests, and `@vapi-ai/web`.
- Deps: `livekit-client`, `livekit-server-sdk`, `@livekit/agents` added;
  `agent:livekit` npm script added; `.env.example` documents the three vars.
- Docs: this file; `README.md` current-work section updated.

## 4. Still blocked / not verified (needs a human or live creds)

1. **LiveKit credentials are not in this branch** (placeholders only). Set
   `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` in the server env
   (Vercel/Lovable secrets) before any live call. **Rotate the secret first**
   (it was pasted in chat on 2026-12-10).
2. **The agent worker has nowhere to run yet.** It needs an always-on host;
   pick one (VPS / Fly.io / LiveKit Cloud managed agents) and deploy it, then
   make a real test call. No live call has been made from this branch.
3. **Verification now run (2026-12-10, Hamza approved).** `npx tsc --noEmit`
   exit 0; `bun run test`: 738/738 tests pass (one file,
   `GiftCardsPage.test.tsx`, fails at file level — pre-existing, it fails
   identically on the pristine worktree because this sandbox has no
   `SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY`); `bun run build` exit 0. Fixes
   made to get here: `SttPlugin` retyped to the installed SDK stream types
   and `transcribePcm` rewritten to the streaming API (Inference STT has no
   batch `recognize()`); `token.server.test.ts` runs under node env (jose
   realm) with a window-guarded test setup; `routeTree.gen.ts` regenerated
   by the build (no hand edits); `@livekit/agents`/`@livekit/rtc-node`
   kept out of the Nitro bundle with `/* @vite-ignore */` (see 2.8). A real
   room join, agent speech, barge-in, voice-note transcription, one-shot
   speech and voiceover have NOT been exercised against LiveKit Cloud — they
   need (1) + (2).
4. **Word timestamps** depend on what the installed `@livekit/agents`
   Inference plugins expose (`add_timestamps` / STT words). If they are
   absent at runtime, voiceover returns `words: []` and karaoke captions are
   omitted (never estimated); `transcribe_words` reports the same.
5. **Product decisions (open, Hamza):** Anam video-avatar scope; Telnyx PSTN
   transcription model; LiveKit keys into the `provider_api_keys` pool +
   Telegram admin (needs a schema change); per-call usage charging via a
   worker→server hook.
6. **GitHub + Vercel preview (Dec 10, 2026).** Branch `fix/livekit-voice` is pushed (PR #13, open, NOT merged, main untouched). Vercel project `cosmic-momentum-guide` (prj_qs7TBKERgXmtej0sYXwppomlMw8Y) is linked to the repo; pushes to this branch auto-deploy as **preview** deployments (the Vercel API cannot create previews — only git pushes trigger them). Env vars are set on the Vercel project as Preview, branch-scoped to `fix/livekit-voice`: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` (rotated pair, values never stored), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (copied from the Supabase dashboard — Lovable's link to the Supabase project is broken, "project may have been deleted", but the project kcrssdgsefhpzoidlhhm is alive; the link needs relinking in Lovable separately). `vercel.json` CSP `connect-src` allows `https://*.livekit.cloud` + `wss://*.livekit.cloud` (commit eb6abef). Merge through github.com in the browser when Hamza approves — merging syncs to Lovable (production).
