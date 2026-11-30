import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { PeopleThread, PersonInfo, ThreadBot } from "@/lib/people/peopleApi";

vi.mock("@/lib/people/peopleApi", () => ({
  peopleApi: {
    invite: vi.fn(), saveGroup: vi.fn(), saveGroupControls: vi.fn(async () => undefined),
    setMemberRole: vi.fn(async () => undefined), removeBot: vi.fn(async () => undefined),
    previewPublicGroup: vi.fn(async () => ({ name: "Team", description: "", avatarUrl: null, memberCount: 4, requiresApproval: true })),
    joinPublicGroup: vi.fn(async () => ({ status: "pending", threadId: "group" })),
  },
  personLabel: (person: PersonInfo | null | undefined) => person?.displayName || person?.username || "Person",
  normalizeUsername: (value: string) => value.trim().replace(/^@/, "").toLowerCase(),
}));

vi.mock("@/components/common/CeyoConfirm", () => ({ askConfirm: vi.fn(async () => true) }));

import { GroupDetails, PendingGroupInvitation } from "./GroupDetails";
import { peopleApi } from "@/lib/people/peopleApi";
import { captureGroupInvite } from "@/lib/people/inviteState";

const thread: PeopleThread = { id: "group", kind: "group", name: "Weekend plans", description: "Our shared plans", avatar_url: null, created_by: "me" };
const members: PersonInfo[] = [{ id: "me", username: "owner", displayName: "Owner", avatarUrl: null, role: "owner" }, { id: "friend", username: "friend", displayName: "Friend", avatarUrl: null, role: "member" }];

beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); window.history.replaceState({}, "", "/"); });
const bots: ThreadBot[] = [{ id: "bot", name: "Planner", look: null, addedBy: "me" }];

it("opens the unified member picker from group information", () => {
  const onAdd = vi.fn();
  render(<GroupDetails thread={thread} members={members} bots={bots} requests={[]} userId="me" onClose={vi.fn()} onSaved={vi.fn()} onPerson={vi.fn()} onAdd={onAdd} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit group" }));
  fireEvent.click(screen.getByRole("button", { name: /Add people or bots/ }));
  expect(onAdd).toHaveBeenCalledTimes(1);
});

it("shows Save only after group information changes", () => {
  render(<GroupDetails thread={thread} members={members} bots={bots} requests={[]} userId="me" onClose={vi.fn()} onSaved={vi.fn()} onPerson={vi.fn()} onAdd={vi.fn()} />);
  expect(screen.queryByRole("button", { name: "Save group information" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Edit group" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Group name" }), { target: { value: "New plans" } });
  expect(screen.getByRole("button", { name: "Save group information" })).toBeEnabled();
});

it("saves the public username and both join controls together", async () => {
  render(<GroupDetails thread={thread} members={members} bots={bots} requests={[]} userId="me" onClose={vi.fn()} onSaved={vi.fn()} onPerson={vi.fn()} onAdd={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit group" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Public group username" }), { target: { value: "@Weekend_Plan" } });
  fireEvent.click(screen.getByRole("switch", { name: /Only admins can add members/ }));
  fireEvent.click(screen.getByRole("switch", { name: /Approve new members/ }));
  fireEvent.click(screen.getByRole("button", { name: "Save group information" }));
  await waitFor(() => expect(peopleApi.saveGroupControls).toHaveBeenCalledWith("group", "Weekend plans", null, "weekend_plan", true, true));
});

it("lets the owner appoint an admin and remove a bot", async () => {
  render(<GroupDetails thread={thread} members={members} bots={bots} requests={[]} userId="me" onClose={vi.fn()} onSaved={vi.fn()} onPerson={vi.fn()} onAdd={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit group" }));
  fireEvent.click(screen.getByRole("button", { name: "Make admin: Friend" }));
  await waitFor(() => expect(peopleApi.setMemberRole).toHaveBeenCalledWith("group", "friend", "admin"));
  fireEvent.click(screen.getByRole("button", { name: "Remove Planner" }));
  await waitFor(() => expect(peopleApi.removeBot).toHaveBeenCalledWith("group", "bot"));
});

it("keeps an approval-required public join pending instead of opening the group", async () => {
  window.history.replaceState({}, "", "/g/team");
  captureGroupInvite();
  const onJoined = vi.fn();
  render(<PendingGroupInvitation onJoined={onJoined} />);
  fireEvent.click(await screen.findByRole("button", { name: "Request to join" }));
  expect(await screen.findByRole("button", { name: "Request sent" })).toBeDisabled();
  expect(peopleApi.joinPublicGroup).toHaveBeenCalledWith("team");
  expect(onJoined).not.toHaveBeenCalled();
});

 it("cancels draft changes without saving the group", () => {
  render(<GroupDetails thread={thread} members={members} bots={bots} requests={[]} userId="me" onClose={vi.fn()} onSaved={vi.fn()} onPerson={vi.fn()} onAdd={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit group" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Group name" }), { target: { value: "Unsaved draft" } });
  fireEvent.click(screen.getByRole("button", { name: "Back to group profile" }));
  expect(peopleApi.saveGroupControls).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Edit group" }));
  expect(screen.getByRole("textbox", { name: "Group name" })).toHaveValue("Weekend plans");
});
