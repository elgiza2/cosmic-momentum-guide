import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import config from "../../capacitor.config";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe("Android production domain", () => {
  it("loads app.ceyo.si over HTTPS in the shell source", () => {
    expect(config.server?.url).toBe("https://app.ceyo.si");
    expect(config.server?.cleartext).toBe(false);
  });

  it("loads the current published site for a Play-compatible test build", async () => {
    vi.stubEnv('CEYO_ANDROID_PLAY_TEST', '1');
    vi.resetModules();
    const testConfig = (await import('../../capacitor.config')).default;
    expect(testConfig.server?.url).toBe('https://cosmic-momentum-guide.lovable.app');
    expect(testConfig.server?.cleartext).toBe(false);
  });

  it("loads the same current site for the separately installable trial", async () => {
    vi.stubEnv('CEYO_ANDROID_TRY', '1');
    vi.resetModules();
    const trialConfig = (await import('../../capacitor.config')).default;
    expect(trialConfig.server?.url).toBe('https://cosmic-momentum-guide.lovable.app');
    expect(trialConfig.server?.cleartext).toBe(false);
    const gradle = readFileSync('android/app/build.gradle', 'utf8');
    expect(gradle).toContain('applicationId (System.getenv("CEYO_ANDROID_TRY") == "1" ? "si.ceyo.app.trial" : "si.ceyo.app")');
  });

  it("keeps native capabilities bound to app.ceyo.si", () => {
    const bridge = readFileSync("android/app/src/main/java/si/ceyo/app/assistant/MegsyBridge.java", "utf8");
    expect(bridge).toContain('TRUSTED_HOST = si.ceyo.app.BuildConfig.WEB_HOST');
    expect(bridge).not.toContain("lovable.app");
  });
});