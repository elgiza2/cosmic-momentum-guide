import { afterEach, beforeEach, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc } }));
vi.mock("@/lib/keys/providerKey.server", () => ({ getProviderKey: vi.fn() }));
import { createKashierOrder, subscriptionDiscount } from "./kashier.server";

beforeEach(() => {
  rpc.mockReset();
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ rates: { EGP: 50 } })));
});
afterEach(() => vi.unstubAllGlobals());

it("uses the atomic server order's 50% first-month amount, including PostgREST array rows", async () => {
  rpc.mockImplementation(async (name: string) => ({ error: null, data: name === "read_kashier_credentials"
    ? { KASHIER_MERCHANT_ID: "fixture-merchant", KASHIER_PAYMENT_API_KEY: "fixture-secret" }
    : [{ id: "existing-first-order", amount: 500, discount_percent: 50 }] }));
  const order = await createKashierOrder("owner", "plus", "monthly", "card", "https://example.org");
  expect(order).toMatchObject({ orderId: "existing-first-order", amount: 500, discountPercent: 50 });
  expect(rpc).toHaveBeenCalledWith("create_kashier_promotional_order", expect.objectContaining({ p_user: "owner", p_full_usd: 20, p_full_egp: 1000 }));
});
it("uses the atomic server order's 60% renewal amount", async () => {
  rpc.mockImplementation(async (name: string) => ({ error: null, data: name === "read_kashier_credentials"
    ? { KASHIER_MERCHANT_ID: "fixture-merchant", KASHIER_PAYMENT_API_KEY: "fixture-secret" }
    : { id: "renewal-order", amount: 400, discount_percent: 60 } }));
  const order = await createKashierOrder("owner", "plus", "monthly", "card", "https://example.org");
  expect(order).toMatchObject({ amount: 400, discountPercent: 60 });
});
it("creates a full-price one-time gift order without a promotional subscription order", async () => {
  rpc.mockImplementation(async (name: string) => ({ error: null, data: name === "read_kashier_credentials"
    ? { KASHIER_MERCHANT_ID: "fixture-merchant", KASHIER_PAYMENT_API_KEY: "fixture-secret" }
    : { id: "gift-card" } }));
  const order = await createKashierOrder("owner", "plus", "monthly", "card", "https://example.org", true);
  expect(order).toMatchObject({ amount: 1000, discountPercent: 0, redirect: expect.stringMatching(/\/settings\/gift-cards\?order=ceyo_gift_/) });
  expect(rpc).toHaveBeenCalledWith("create_gift_card_order", expect.objectContaining({ p_user: "owner", p_amount: 1000, p_usd: 20, p_provider: "kashier", p_code: expect.stringMatching(/^CEYO-[A-Z0-9]{5}-[A-Z0-9]{5}$/) }));
  expect(rpc).not.toHaveBeenCalledWith("create_kashier_promotional_order", expect.anything());
});
it("does not invent a discount when eligibility storage is unavailable", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "unavailable" } });
  await expect(subscriptionDiscount("owner", "monthly")).rejects.toThrow("could not be verified");
});