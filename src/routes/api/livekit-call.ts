import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const noStore = { "Cache-Control": "no-store" };

/**
 * LiveKit call token endpoint (replaces the old Deepgram-grant `/api/voice-call`).
 * Authenticates, gates on usage, resolves the bot (incl. the native `?ceyoCall=1`
 * primary-bot flow), then mints a short-lived LiveKit access token with the
 * `ceyo-voice-agent` dispatch embedded. The browser never sees LiveKit keys.
 */
async function handle(request: Request) {
  const { authenticate } = await import("@/lib/ceyo/auth.server");
  const auth = await authenticate(request).catch(() => null);
  if (!auth) return Response.json({ error: "Please sign in" }, { status: 401, headers: noStore });
  const { checkUsageAvailable, usageFailure } = await import("@/lib/ceyo/usage.server");
  try { await checkUsageAvailable(auth.db); } catch (error) { return usageFailure(error); }

  const parsed = z.object({
    agentName: z.string().max(120).default(""),
    agentPrompt: z.string().max(6000).default(""),
    reason: z.string().max(2000).default(""),
    voiceId: z.string().max(120).default(""),
    language: z.string().max(20).default(""),
    native: z.boolean().default(false),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid voice request" }, { status: 400, headers: noStore });
  const b = parsed.data;

  if (b.native) {
    const { data: profile } = await auth.db.from("profiles").select("primary_bot_id").eq("id", auth.userId).maybeSingle();
    if (!profile?.primary_bot_id) return Response.json({ error: "Set up your primary bot in Ceyo first" }, { status: 409, headers: noStore });
    const { data: bot } = await auth.db.from("bots").select("name,instructions,look").eq("id", profile.primary_bot_id).eq("owner_id", auth.userId).maybeSingle();
    if (!bot) return Response.json({ error: "Primary bot unavailable" }, { status: 404, headers: noStore });
    const { nativeVoiceIdentity } = await import("@/lib/audio/nativeVoiceIdentity");
    const identity = nativeVoiceIdentity(bot.look);
    if (!identity.voiceId) return Response.json({ error: "Open a voice call in Ceyo once to set up your bot's voice" }, { status: 409, headers: noStore });
    b.agentName = bot.name; b.agentPrompt = bot.instructions || ""; b.voiceId = identity.voiceId;
    b.language = identity.language;
  }

  const { callLanguage } = await import("@/lib/calls/callLanguage.server");
  const language = await callLanguage(auth.db, auth.userId, String(b.language || ""));
  const { requireLivekitCredentials, LIVEKIT_NOT_CONFIGURED } = await import("@/lib/livekit/credentials.server");
  let creds;
  try {
    creds = requireLivekitCredentials();
  } catch {
    return Response.json({ error: LIVEKIT_NOT_CONFIGURED }, { status: 503, headers: noStore });
  }
  const { mintLivekitCallToken } = await import("@/lib/livekit/token.server");
  const { LIVEKIT_DEFAULT_VOICE_ID } = await import("@/lib/livekit/session");
  const room = `ceyo-call-${auth.userId.slice(0, 8)}-${crypto.randomUUID().slice(0, 8)}`;
  const token = await mintLivekitCallToken(creds, {
    room,
    identity: `user-${auth.userId}`,
    name: b.agentName || undefined,
    metadata: {
      agentName: String(b.agentName || "").slice(0, 120),
      agentPrompt: String(b.agentPrompt || "").slice(0, 6000),
      reason: String(b.reason || "").slice(0, 2000),
      voiceId: String(b.voiceId || LIVEKIT_DEFAULT_VOICE_ID),
      language,
    },
  });
  return Response.json({ ...token, agentName: b.agentName, language }, { headers: noStore });
}

export const Route = createFileRoute("/api/livekit-call")({ server: { handlers: {
  POST: ({ request }) => handle(request),
} } });
