export type DevicePermissionKind = "notifications" | "contacts" | "location" | "microphone" | "alarms" | "overlay" | "full_screen_calls";

/** Only permissions used by registered native capabilities are advertised. */
export function devicePermissionKinds(native: boolean): readonly DevicePermissionKind[] {
  return native ? ["notifications", "contacts", "location", "microphone", "alarms", "overlay", "full_screen_calls"] : ["notifications", "contacts", "location", "microphone"];
}