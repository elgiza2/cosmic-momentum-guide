import { createFileRoute } from "@tanstack/react-router";

async function handle(request: Request) {
  const { authenticate } = await import("@/lib/ceyo/auth.server");
  const auth = await authenticate(request).catch(() => null);
  if (!auth) return Response.json({ error: "Please sign in" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const { checkUsageAvailable, usageFailure, chargeUsage } = await import("@/lib/ceyo/usage.server");
  if (request.method === "POST") {
    try { await checkUsageAvailable(auth.db); } catch (error) { return usageFailure(error); }
  }

  if (request.method === "GET") {
    // No provider call: curated voices + the caller's own stored bot voices.
    const { buildVoiceCatalogue, storedVoicesFromLooks } = await import("@/lib/livekit/catalogue");
    const { data } = await auth.db.from("bots").select("look").eq("owner_id", auth.userId).limit(200);
    const voices = buildVoiceCatalogue(storedVoicesFromLooks((data || []).map((b: { look?: unknown }) => b.look)));
    return Response.json({ voices }, { headers: { "Cache-Control": "no-store" } });
  }

  const { speechInput } = await import("@/lib/audio/voiceSchema");
  const body: unknown = await request.json().catch(() => null);
  if (!speechInput.safeParse(body).success) return Response.json({ error: "Invalid speech request" }, { status: 400 });
  const { text, voiceId, language } = speechInput.parse(body);
  try { await chargeUsage(auth.userId, `speech:${crypto.randomUUID()}`); } catch (error) { return usageFailure(error); }

  const { requireLivekitCredentials, LIVEKIT_NOT_CONFIGURED } = await import("@/lib/livekit/credentials.server");
  let creds;
  try {
    creds = requireLivekitCredentials();
  } catch {
    return Response.json({ error: LIVEKIT_NOT_CONFIGURED }, { status: 503 });
  }
  try {
    const { synthesizeSpeech } = await import("@/lib/livekit/speech.server");
    const { wav } = await synthesizeSpeech(creds, { text, voiceId, language });
    return new Response(wav as unknown as BodyInit, { headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("not configured")) return Response.json({ error: LIVEKIT_NOT_CONFIGURED }, { status: 503 });
    return Response.json({ error: "Voice service unavailable. Please try again." }, { status: 502 });
  }
}

export const Route = createFileRoute("/api/voice")({ server: { handlers: {
  GET: ({ request }) => handle(request), POST: ({ request }) => handle(request),
} } });
