import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ from: vi.fn(), update: vi.fn(), toast: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: mocks.from,
  channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
  removeChannel: vi.fn(),
} }));
vi.mock("sonner", () => ({ toast: { error: mocks.toast } }));
import { ResourceList } from "./ResourceList";
const row = { id: "routine", title: "Daily research", goal: "Read new sources", active: true, lease_until: null, next_run_at: "2026-11-27T11:00:00Z" };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockImplementation(() => {
    const chain = { select: vi.fn(() => chain), order: vi.fn(() => chain), limit: vi.fn(async () => ({ data: [row], error: null })), eq: vi.fn(() => chain), update: mocks.update, maybeSingle: vi.fn(async () => ({ data: { id: row.id }, error: null })) };
    mocks.update.mockReturnValue(chain);
    return chain;
  });
});
it("submits one state change while its save is pending", async () => {
  let release: (() => void) | undefined;
  mocks.from.mockImplementation(() => {
    const chain = { select: vi.fn(() => chain), order: vi.fn(() => chain), limit: vi.fn(async () => ({ data: [row], error: null })), eq: vi.fn(() => chain), update: mocks.update, maybeSingle: vi.fn(() => new Promise((resolve) => { release = () => resolve({ data: { id: row.id }, error: null }); })) };
    mocks.update.mockReturnValue(chain);
    return chain;
  });
  render(<ResourceList kind="routines" />);
  const pause = await screen.findByRole("button", { name: "Pause Daily research" });
  fireEvent.click(pause);
  fireEvent.click(pause);
  expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ active: false });
  release?.();
  await waitFor(() => expect(pause).not.toBeDisabled());
});
it("does not show the removed standalone refresh button", async () => {
  render(<ResourceList kind="routines" />);
  expect(await screen.findByText("Daily research")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Refresh routines" })).not.toBeInTheDocument();
});
it("reports a failed save instead of claiming the routine changed", async () => {
  mocks.from.mockImplementation(() => {
    const chain = { select: vi.fn(() => chain), order: vi.fn(() => chain), limit: vi.fn(async () => ({ data: [row], error: null })), eq: vi.fn(() => chain), update: mocks.update, maybeSingle: vi.fn(async () => ({ data: null, error: { message: "denied" } })) };
    mocks.update.mockReturnValue(chain);
    return chain;
  });
  render(<ResourceList kind="routines" />);
  fireEvent.click(await screen.findByRole("button", { name: "Pause Daily research" }));
  await waitFor(() => expect(mocks.toast).toHaveBeenCalledTimes(1));
  expect(mocks.update).toHaveBeenCalledWith({ active: false });
});