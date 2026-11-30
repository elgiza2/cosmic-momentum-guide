import { beforeEach, expect, it } from "vitest";
import { captureGroupInvite, clearGroupInvite, pendingGroupInvite, pendingGroupUsername } from "./inviteState";

beforeEach(() => {
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
});

it("captures a Telegram-style group username path", () => {
  window.history.replaceState({}, "", "/g/weekend_plans");
  captureGroupInvite();
  expect(pendingGroupUsername()).toBe("weekend_plans");
  expect(pendingGroupInvite()).toBeNull();
  clearGroupInvite();
  expect(pendingGroupUsername()).toBeNull();
  expect(window.location.pathname).toBe("/index");
});

it("keeps token invitations and username links independent", () => {
  window.history.replaceState({}, "", "/index?groupInvite=123e4567-e89b-42d3-a456-426614174000&group=team_chat");
  captureGroupInvite();
  expect(pendingGroupInvite()).toBe("123e4567-e89b-42d3-a456-426614174000");
  expect(pendingGroupUsername()).toBe("team_chat");
});
