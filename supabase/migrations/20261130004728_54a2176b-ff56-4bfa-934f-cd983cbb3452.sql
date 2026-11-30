CREATE INDEX IF NOT EXISTS gift_cards_redeemed_by_idx ON public.gift_cards(redeemed_by);
DROP POLICY "Purchasers and recipients can view their gift cards" ON public.gift_cards;
CREATE POLICY "Purchasers and recipients can view their gift cards"
  ON public.gift_cards FOR SELECT TO authenticated
  USING (purchaser_id = (select auth.uid()) OR redeemed_by = (select auth.uid()));