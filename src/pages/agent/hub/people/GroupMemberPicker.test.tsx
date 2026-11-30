import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { AgentInfo } from "@/lib/agentsky/client";

const api = vi.hoisted(() => ({ search: vi.fn() }));
vi.mock("@/lib/people/peopleApi", () => ({
  normalizeUsername: (value: string) => value.trim().toLowerCase(),
  peopleApi: { search: api.search },
  personLabel: (person: { displayName: string }) => person.displayName,
}));
vi.mock("../HubParts", () => ({ BotAvatar: () => <span /> }));
import { GroupMemberPicker } from "./GroupMemberPicker";

const agent: AgentInfo = { id: "bot-a", name: "Marketing bot", description: "Campaign planning", color: "mono", prompt: "", isDefault: false, createdAt: "2026-11-30T00:00:00Z" };
const person = { id: "person-a", displayName: "Maya", username: "maya", avatarUrl: null };
beforeEach(() => { vi.clearAllMocks(); api.search.mockResolvedValue([person]); });

it("adds people and bots through the same picker using their own identities", async () => {
  const onAddPerson = vi.fn(async () => {});
  const onAddBot = vi.fn(async () => {});
  render(<GroupMemberPicker agents={[agent]} members={[]} bots={[]} addingAll={false} onAddPerson={onAddPerson} onAddBot={onAddBot} onAddAll={vi.fn()} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Search people and bots" }), { target: { value: "ma" } });
  fireEvent.click(await screen.findByRole("button", { name: /Maya/ }));
  await waitFor(() => expect(onAddPerson).toHaveBeenCalledWith(person));
  fireEvent.click(screen.getByRole("button", { name: /Marketing bot/ }));
  await waitFor(() => expect(onAddBot).toHaveBeenCalledWith("bot-a"));
});

it("retains one-click bulk bot addition", () => {
  const onAddAll = vi.fn();
  render(<GroupMemberPicker agents={[agent]} members={[]} bots={[]} addingAll={false} onAddPerson={vi.fn()} onAddBot={vi.fn()} onAddAll={onAddAll} />);
  fireEvent.click(screen.getByRole("button", { name: "Add all bots" }));
  expect(onAddAll).toHaveBeenCalledTimes(1);
});

it("does not add a bot already in the group", () => {
  const onAddBot = vi.fn();
  render(<GroupMemberPicker agents={[agent]} members={[]} bots={[{ id: "bot-a", name: "Marketing bot", look: null, addedBy: "owner" }]} addingAll={false} onAddPerson={vi.fn()} onAddBot={onAddBot} onAddAll={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /Marketing bot/ }));
  expect(onAddBot).not.toHaveBeenCalled();
});