/** Pure LiveKit token minting: no env access, no network — safe to unit-test with dummy keys. */
import { AccessToken, RoomAgentDispatch, RoomConfiguration } from "livekit-server-sdk";
import type { LivekitCredentials } from "./credentials.server";
import { LIVEKIT_AGENT_NAME, type LivekitCallMetadata } from "./session";

export type LivekitCallToken = { token: string; url: string; room: string };

export async function mintLivekitCallToken(
  creds: LivekitCredentials,
  input: { room: string; identity: string; name?: string; metadata: LivekitCallMetadata },
): Promise<LivekitCallToken> {
  const token = new AccessToken(creds.apiKey, creds.apiSecret, {
    identity: input.identity,
    name: input.name,
    ttl: "2h",
  });
  token.addGrant({ roomJoin: true, room: input.room, canPublish: true, canSubscribe: true });
  token.roomConfig = new RoomConfiguration({
    agents: [
      new RoomAgentDispatch({
        agentName: LIVEKIT_AGENT_NAME,
        metadata: JSON.stringify(input.metadata),
      }),
    ],
  });
  return { token: await token.toJwt(), url: creds.url, room: input.room };
}
