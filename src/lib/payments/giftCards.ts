import { supabase } from "@/integrations/supabase/legacyClient";
import type { BillingInterval, Tier } from "./plans";

export type GiftCard = {
  id: string;
  order_id: string;
  code: string;
  tier: Tier;
  interval: BillingInterval;
  status: "pending" | "paid" | "redeemed";
  redeemed_at: string | null;
  created_at: string;
};

export const GIFT_CODE_RE = /^CEYO-[A-Z0-9]{5}-[A-Z0-9]{5}$/;
export const normalizeGiftCode = (value: string) => value.toUpperCase().replace(/\s+/g, "").trim();
export const isGiftCode = (value: string) => GIFT_CODE_RE.test(normalizeGiftCode(value));

export async function listGiftCards(): Promise<GiftCard[]> {
  const { data, error } = await supabase
    .from("gift_cards")
    .select("id,order_id,code,tier,interval,status,redeemed_at,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []) as GiftCard[];
}

export async function redeemGiftCard(value: string) {
  const code = normalizeGiftCode(value);
  if (!GIFT_CODE_RE.test(code)) throw new Error("Enter a valid code like CEYO-ABCDE-23456");
  const { data, error } = await supabase.rpc("redeem_gift_card", { p_code: code });
  if (error) throw new Error(error.message);
  return data as { ok: boolean; plan: Tier; interval: BillingInterval; current_period_end: string };
}
