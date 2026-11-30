import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ list: vi.fn(), redeem: vi.fn() }));
vi.mock("@/lib/payments/giftCards", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/payments/giftCards")>();
  return { ...actual, listGiftCards: api.list, redeemGiftCard: api.redeem };
});
vi.mock("@/components/billing/CheckoutSheet", () => ({ CheckoutSheet: (props: { gift: boolean; tier: string; interval: string }) => <div role="dialog">{`${props.gift}-${props.tier}-${props.interval}`}</div> }));
vi.mock("@/hooks/useSmartBack", () => ({ backToPrevious: (fallback: () => void) => fallback() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import GiftCardsPage from "./GiftCardsPage";

const renderPage = () => render(<MemoryRouter><GiftCardsPage /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  api.list.mockResolvedValue([]);
  api.redeem.mockResolvedValue({ ok: true, plan: "pro", interval: "yearly", current_period_end: "2027-11-30T00:00:00Z" });
});

describe("gift-card page", () => {
  it("opens gift checkout for the selected plan without starting a purchaser subscription", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Ceyo Pro/ }));
    fireEvent.click(screen.getByRole("button", { name: "Yearly" }));
    fireEvent.click(screen.getByRole("button", { name: "Buy gift card · $599" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("true-pro-yearly");
    expect(api.redeem).not.toHaveBeenCalled();
  });

  it("rejects a malformed code before calling the server", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Redeem", exact: true }));
    fireEvent.change(screen.getByRole("textbox", { name: "Gift card code" }), { target: { value: "BAD" } });
    fireEvent.click(screen.getByRole("button", { name: "Redeem gift card" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a valid code");
    expect(api.redeem).not.toHaveBeenCalled();
  });

  it("redeems a valid code and reports the activated plan", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Redeem", exact: true }));
    fireEvent.change(screen.getByRole("textbox", { name: "Gift card code" }), { target: { value: "ceyo-ab12c-def34" } });
    fireEvent.click(screen.getByRole("button", { name: "Redeem gift card" }));
    await waitFor(() => expect(api.redeem).toHaveBeenCalledWith("CEYO-AB12C-DEF34"));
    expect(await screen.findByRole("status")).toHaveTextContent("Ceyo Pro is active until");
  });
});
