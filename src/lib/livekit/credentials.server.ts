/**
 * Server-only LiveKit Cloud credentials.
 *
 * Env only — the `provider_api_keys` pool stores one key string per provider,
 * but LiveKit needs a key+secret pair, and adding pool columns needs a DB
 * migration (Lovable-owned). The browser never sees these values; it only ever
 * receives a short-lived access token minted by `token.server.ts`.
 */
export type LivekitCredentials = { url: string; apiKey: string; apiSecret: string };

export const LIVEKIT_NOT_CONFIGURED = "LiveKit voice is not connected";

function readEnv(env: NodeJS.ProcessEnv): LivekitCredentials | null {
  const url = (env.LIVEKIT_URL || "").trim();
  const apiKey = (env.LIVEKIT_API_KEY || "").trim();
  const apiSecret = (env.LIVEKIT_API_SECRET || "").trim();
  if (!url || !apiKey || !apiSecret) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "wss:" && parsed.protocol !== "https:") return null;
  } catch {
    return null;
  }
  return { url, apiKey, apiSecret };
}

/** Returns the credentials, or null when any of the three env vars is missing/invalid. */
export function getLivekitCredentials(env: NodeJS.ProcessEnv = process.env): LivekitCredentials | null {
  return readEnv(env);
}

/** Returns the credentials, or throws a user-facing error when they are missing. */
export function requireLivekitCredentials(env: NodeJS.ProcessEnv = process.env): LivekitCredentials {
  const creds = readEnv(env);
  if (!creds) throw new Error(LIVEKIT_NOT_CONFIGURED);
  return creds;
}
