import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Android 1.3.1 release", () => {
  const gradle = readFileSync("android/app/build.gradle", "utf8");

  it("uses the requested release name", () => {
    expect(gradle).toContain('versionName (System.getenv("CEYO_ANDROID_TRY") == "1" ? "1.3.1-try" : "1.3.1")');
  });

  it("increments the upload code beyond the previously uploaded version 13", () => {
    expect(gradle).toContain("versionCode = (System.getenv('CEYO_ANDROID_VERSION_CODE') ?: '14').toInteger()");
  });
});