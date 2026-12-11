import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/voice-transcribe")({ server: { handlers: {
  POST: async ({ request }) => {
    const { authenticate } = await import("@/lib/ceyo/auth.server");
    const auth = await authenticate(request).catch(() => null);
    if (!auth) return Response.json({ error: "Please sign in" }, { status: 401 });
    const { checkUsageAvailable, usageFailure } = await import("@/lib/ceyo/usage.server");
    try { await checkUsageAvailable(auth.db); } catch (error) { return usageFailure(error); }
    try {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof Blob) || !file.size || file.size > 20 * 1024 * 1024 || !/^(audio|video)\//.test(file.type))
        return Response.json({ error: "Upload an audio recording smaller than 20 MB." }, { status: 400 });
      const { chargeUsage } = await import("@/lib/ceyo/usage.server");
      try { await chargeUsage(auth.userId, `transcribe:${crypto.randomUUID()}`); } catch (error) { return usageFailure(error); }
      // The client decodes the recording to 16-bit PCM WAV before upload (Node has
      // no webm/opus decoder and the serverless route has no ffmpeg).
      const { decodeWav, transcribePcm } = await import("@/lib/livekit/speech.server");
      const { requireLivekitCredentials, LIVEKIT_NOT_CONFIGURED } = await import("@/lib/livekit/credentials.server");
      let creds;
      try {
        creds = requireLivekitCredentials();
      } catch {
        return Response.json({ error: LIVEKIT_NOT_CONFIGURED }, { status: 503 });
      }
      let parsed;
      try {
        parsed = decodeWav(new Uint8Array(await file.arrayBuffer()));
      } catch {
        return Response.json({ error: "Upload a WAV recording." }, { status: 400 });
      }
      const { text } = await transcribePcm(creds, parsed);
      return Response.json({ text }, { headers: { "Cache-Control": "no-store" } });
    } catch { return Response.json({ error: "Could not transcribe the recording." }, { status: 502 }); }
  },
} } });
