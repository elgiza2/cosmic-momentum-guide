import { describe, expect, it } from "vitest";
import { getLivekitCredentials, requireLivekitCredentials, LIVEKIT_NOT_CONFIGURED } from "./credentials.server";

const good = { LIVEKIT_URL: "wss://test.livekit.cloud", LIVEKIT_API_KEY: "key", LIVEKIT_API_SECRET: "secret" };

describe("LiveKit credentials", () => {
  it("reads the three env vars", () => {
    expect(getLivekitCredentials(good as never)).toEqual({ url: "wss://test.livekit.cloud", apiKey: "key", apiSecret: "secret" });
    expect(requireLivekitCredentials(good as never).url).toBe("wss://test.livekit.cloud");
  });
  it("accepts an https URL", () => {
    expect(getLivekitCredentials({ ...good, LIVEKIT_URL: "https://test.livekit.cloud" } as never)?.url).toBe("https://test.livekit.cloud");
  });
  it("returns null when any var is missing", () => {
    expect(getLivekitCredentials({ LIVEKIT_URL: "wss://x", LIVEKIT_API_KEY: "k" } as never)).toBeNull();
    expect(getLivekitCredentials({} as never)).toBeNull();
  });
  it("rejects non-wss/https URLs", () => {
    expect(getLivekitCredentials({ ...good, LIVEKIT_URL: "http://test.livekit.cloud" } as never)).toBeNull();
    expect(getLivekitCredentials({ ...good, LIVEKIT_URL: "not a url" } as never)).toBeNull();
  });
  it("require throws the user-facing message when unconfigured", () => {
    expect(() => requireLivekitCredentials({} as never)).toThrow(LIVEKIT_NOT_CONFIGURED);
  });
});
