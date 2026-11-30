import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn(async () => ({ data: true, error: null }));
const existingOrder = vi.fn(async (): Promise<{ data: { user_id: string; purpose: string } | null }> => ({ data: null }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: existingOrder }) }) }) } }));

const USER = "11111111-2222-3333-4444-555555555555";
const TOKEN = "gift-purchase-token-abcdef";

async function serviceAccount() {
  const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const der = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  const b64 = btoa(String.fromCharCode(...der)).replace(/(.{64})/g, "$1\n");
  return JSON.stringify({ client_email: "play@test.iam.gserviceaccount.com", private_key: `-----BEGIN PRIVATE KEY-----\n${b64}\n-----END PRIVATE KEY-----\n` });
}

function playApi(purchase: Record<string, unknown>) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    calls.push(url);
    if (url.includes("oauth2.googleapis.com")) return Response.json({ access_token: "t" });
    if (url.endsWith(":consume")) return new Response("{}", { status: 200 });
    if (url.includes("/purchases/products/ceyo_gift_pro_yearly/tokens/")) return Response.json(purchase);
    return new Response("", { status: 404 });
  }));
  return calls;
}

describe("gift cards bought with Google Play", () => {
  beforeEach(async () => {
    vi.unstubAllGlobals(); rpc.mockClear(); existingOrder.mockReset(); existingOrder.mockResolvedValue({ data: null });
    process.env.GOOGLE_PLAY_SERVICE_ACCOUNT = await serviceAccount();
    process.env.GOOGLE_PLAY_PACKAGE_NAME = "si.ceyo.app";
  });

  it("turns a verified purchase into a paid gift order at the plan price and confirms it with Google Play", async () => {
    const calls = playApi({ purchaseState: 0, consumptionState: 0, orderId: "GPA.1", obfuscatedExternalAccountId: USER });
    const { verifyPlayGift } = await import("./googlePlay.server");
    await verifyPlayGift(USER, "pro", "yearly", TOKEN);
    expect(rpc).toHaveBeenCalledWith("create_gift_card_order", expect.objectContaining({ p_user: USER, p_tier: "pro", p_interval: "yearly", p_usd: 599, p_provider: "google_play", p_code: expect.stringMatching(/^CEYO-[A-Z0-9]{5}-[A-Z0-9]{5}$/) }));
    expect(rpc).toHaveBeenCalledWith("settle_payment_order", expect.objectContaining({ p_ref: "GPA.1" }));
    expect(calls.some((u) => u.endsWith(":consume"))).toBe(true);
  });

  it("refuses a purchase made for another account or not paid yet", async () => {
    const { verifyPlayGift } = await import("./googlePlay.server");
    playApi({ purchaseState: 0, obfuscatedExternalAccountId: "99999999-2222-3333-4444-555555555555" });
    await expect(verifyPlayGift(USER, "pro", "yearly", TOKEN)).rejects.toThrow();
    playApi({ purchaseState: 2, obfuscatedExternalAccountId: USER });
    await expect(verifyPlayGift(USER, "pro", "yearly", TOKEN)).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("never creates a second gift when the same purchase is sent again", async () => {
    playApi({ purchaseState: 0, consumptionState: 1, obfuscatedExternalAccountId: USER });
    existingOrder.mockResolvedValue({ data: { user_id: USER, purpose: "gift" } });
    const { verifyPlayGift } = await import("./googlePlay.server");
    await verifyPlayGift(USER, "pro", "yearly", TOKEN);
    expect(rpc).not.toHaveBeenCalledWith("create_gift_card_order", expect.anything());
  });
});
