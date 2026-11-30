import { expect, it } from "vitest";
import { permissionQueueReady } from "./PermissionPromptSheet";

it("never opens the notification permission queue behind an unfinished welcome tour", () => {
  expect(permissionQueueReady(true, false)).toBe(false);
});
it("waits for workspace readiness even after welcome finishes", () => {
  expect(permissionQueueReady(false, true)).toBe(false);
});
it("permits the permission queue only after welcome and workspace readiness", () => {
  expect(permissionQueueReady(true, true)).toBe(true);
});