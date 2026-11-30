import { describe, expect, it } from "vitest";
import { devicePermissionKinds } from "./settingsPermissionCapabilities";

describe("registered device permissions", () => {
  it("offers permissions for registered Android calls, contacts, location and reminders", () => {
    expect(devicePermissionKinds(true)).toEqual(["notifications", "contacts", "location", "microphone", "alarms", "overlay", "full_screen_calls"]);
  });

  it("keeps browser permission requests separate from Android settings", () => {
    expect(devicePermissionKinds(false)).toEqual(["notifications", "contacts", "location", "microphone"]);
  });
});