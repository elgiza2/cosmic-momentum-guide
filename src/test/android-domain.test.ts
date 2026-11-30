import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import config from "../../capacitor.config";

describe("Android production domain", () => {
  it("loads app.ceyo.si over HTTPS in the shell source", () => {
    expect(config.server?.url).toBe("https://app.ceyo.si");
    expect(config.server?.cleartext).toBe(false);
  });

  it("keeps the packaged shell configuration on the same domain", () => {
    const packaged = JSON.parse(readFileSync("android/app/src/main/assets/capacitor.config.json", "utf8"));
    expect(packaged.server.url).toBe("https://app.ceyo.si");
    expect(packaged.server.cleartext).toBe(false);
  });

  it("keeps native capabilities bound to app.ceyo.si", () => {
    const bridge = readFileSync("android/app/src/main/java/si/ceyo/app/assistant/MegsyBridge.java", "utf8");
    expect(bridge).toContain('TRUSTED_HOST = "app.ceyo.si"');
    expect(bridge).not.toContain("lovable.app");
  });
});