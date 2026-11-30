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
const play = vi.hoisted(() => ({ app: false, purchase: vi.fn() }));
vi.mock("@/lib/native/playBilling", () => ({ isPlayApp: () => play.app, purchasePlayGift: play.purchase, playGiftUnsupported: (e: unknown) => /not implemented/i.test(String((e as Error)?.message ?? e)) }));
vi.mock("@/integrations/supabase/legacyClient", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/integrations/supabase/legacyClient")>();
  const auth = actual.supabase.auth as unknown as Record<string, unknown>;
  auth["getUser"] = async () => ({ data: { user: { id: "11111111-2222-3333-4444-555555555555" } } });
  auth["getSession"] = async () => ({ data: { session: { access_token: "t" } } });
  return actual;
});
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import GiftCardsPage from "./GiftCardsPage";

const renderPage = () => render(<MemoryRouter><GiftCardsPage /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  play.app = false;
  api.list.mockResolvedValue([]);
  api.redeem.mockResolvedValue({ ok: true, plan: "pro", interval: "yearly", current_period_end: "2027-11-30T00:00:00Z" });
});

describe("gift-card page", () => {
  it("opens gift checkout for the selected plan without starting a purchaser subscription", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Ceyo Pro/ }));
    fireEvent.click(screen.getByRole("switch", { name: "Gift a full year" }));
    fireEvent.click(screen.getByRole("button", { name: "Buy gift card · $599" }));
    expect(await screen.findByRole("dialog")).toHaveTextContent("true-pro-yearly");
    expect(api.redeem).not.toHaveBeenCalled();
  });

  it("rejects a malformed code before calling the server", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("tab", { name: "Redeem" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Gift card code" }), { target: { value: "BAD" } });
    fireEvent.click(screen.getByRole("button", { name: "Redeem gift card" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a valid code");
    expect(api.redeem).not.toHaveBeenCalled();
  });

  it("redeems a valid code and reports the activated plan", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("tab", { name: "Redeem" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Gift card code" }), { target: { value: "ceyo-ab12c-def34" } });
    fireEvent.click(screen.getByRole("button", { name: "Redeem gift card" }));
    await waitFor(() => expect(api.redeem).toHaveBeenCalledWith("CEYO-AB12C-DEF34"));
    expect(await screen.findByRole("status")).toHaveTextContent("Ceyo Pro is active until");
  });

  it("pays with Google Play only inside the Android app and never opens the web checkout", async () => {
    play.app = true;
    play.purchase.mockResolvedValue("gift-purchase-token");
    const fetchMock = vi.fn(async () => Response.json({ orderId: "play_gift_x" }));
    vi.stubGlobal("fetch", fetchMock);
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Ceyo Pro/ }));
    fireEvent.click(screen.getByRole("button", { name: "Buy with Google Play · $60" }));
    await waitFor(() => expect(play.purchase).toHaveBeenCalledWith("ceyo_gift_pro_monthly", "11111111-2222-3333-4444-555555555555"));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/billing", expect.objectContaining({ body: JSON.stringify({ action: "play_gift", tier: "pro", interval: "monthly", purchaseToken: "gift-purchase-token" }) })));
    expect(screen.queryByRole("dialog")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("asks for an app update instead of the web checkout when the installed app has no Google Play gift purchase", async () => {
    play.app = true;
    play.purchase.mockRejectedValue(new Error('"CeyoPlayBilling.purchaseGift()" is not implemented on android'));
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Buy with Google Play · $20" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Update the Ceyo app");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
