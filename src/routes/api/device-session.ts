import { createFileRoute } from "@tanstack/react-router";

const noStore = { "Cache-Control": "no-store" };

/**
 * Gives the signed-in phone app its own refreshable session for home-screen tools and the
 * standalone voice assistant. Separate from the WebView session so neither rotates the other's
 * refresh token. Only the authenticated caller's own account can be issued.
 */
function issuedRecently(header: string) {
  try {
    const payload = header.replace(/^Bearer\s+/i, "").split(".")[1] ?? "";
    const { iat } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { iat?: number };
    return typeof iat === "number" && Date.now() / 1000 - iat < 20 * 60;
  } catch {
    return false;
  }
}

async function handle(request: Request) {
  const { authenticate } = await import("@/lib/ceyo/auth.server");
  const auth = await authenticate(request).catch(() => null);
  if (!auth) return Response.json({ error: "Please sign in" }, { status: 401, headers: noStore });
  // Only a freshly issued app session may be exchanged, so an old leaked bearer cannot be turned into a lasting one.
  if (!issuedRecently(request.headers.get("authorization") ?? "")) return Response.json({ error: "Please sign in again" }, { status: 401, headers: noStore });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: user, error: userError } = await supabaseAdmin.auth.admin.getUserById(auth.userId);
  const email = user?.user?.email;
  if (userError || !email) return Response.json({ error: "This account cannot use phone tools yet" }, { status: 409, headers: noStore });
  const { data: link, error: linkError } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash || link.user?.id !== auth.userId) return Response.json({ error: "Could not start the phone session" }, { status: 502, headers: noStore });
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.SUPABASE_URL || "https://kcrssdgsefhpzoidlhhm.supabase.co";
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_qoVkpETZyG-dHOq_XYnFPw_vrxR_aJC";
  const anon = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await anon.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  const session = data?.session;
  if (error || !session || session.user.id !== auth.userId) return Response.json({ error: "Could not start the phone session" }, { status: 502, headers: noStore });
  return Response.json({
    userId: auth.userId,
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ?? Math.floor(Date.now() / 1000) + 3000,
    supabaseUrl: url,
    publishableKey: key,
  }, { headers: noStore });
}

export const Route = createFileRoute("/api/device-session")({
  server: { handlers: { POST: async ({ request }) => handle(request) } },
});
