ALTER TABLE public.payment_orders
  ADD COLUMN IF NOT EXISTS purpose text NOT NULL DEFAULT 'subscription';

ALTER TABLE public.payment_orders DROP CONSTRAINT IF EXISTS payment_orders_purpose_check;
ALTER TABLE public.payment_orders
  ADD CONSTRAINT payment_orders_purpose_check CHECK (purpose IN ('subscription', 'gift'));

CREATE TABLE public.gift_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL UNIQUE REFERENCES public.payment_orders(id) ON DELETE CASCADE,
  purchaser_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  tier text NOT NULL,
  interval text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  redeemed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  redeemed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.gift_cards TO authenticated;
GRANT ALL ON public.gift_cards TO service_role;
ALTER TABLE public.gift_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Purchasers and recipients can view their gift cards"
  ON public.gift_cards FOR SELECT TO authenticated
  USING (purchaser_id = auth.uid() OR redeemed_by = auth.uid());

ALTER TABLE public.gift_cards DROP CONSTRAINT IF EXISTS gift_cards_plan_check;
ALTER TABLE public.gift_cards ADD CONSTRAINT gift_cards_plan_check
  CHECK (tier IN ('plus', 'pro', 'ultra') AND interval IN ('monthly', 'yearly'));
ALTER TABLE public.gift_cards DROP CONSTRAINT IF EXISTS gift_cards_status_check;
ALTER TABLE public.gift_cards ADD CONSTRAINT gift_cards_status_check
  CHECK (status IN ('pending', 'paid', 'redeemed'));
CREATE INDEX gift_cards_purchaser_idx ON public.gift_cards(purchaser_id, created_at DESC);
CREATE TRIGGER update_gift_cards_updated_at BEFORE UPDATE ON public.gift_cards
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.create_gift_card_order(
  p_user uuid, p_order text, p_code text, p_tier text, p_interval text,
  p_amount numeric, p_currency text, p_usd numeric, p_provider text, p_method text
) RETURNS public.gift_cards
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_card public.gift_cards;
BEGIN
  IF p_user IS NULL OR p_tier NOT IN ('plus','pro','ultra') OR p_interval NOT IN ('monthly','yearly') OR p_amount <= 0 OR p_usd <= 0 THEN
    RAISE EXCEPTION 'Invalid gift order';
  END IF;
  IF p_code !~ '^CEYO-[A-Z0-9]{5}-[A-Z0-9]{5}$' THEN RAISE EXCEPTION 'Invalid gift code'; END IF;
  INSERT INTO public.payment_orders(id,user_id,tier,interval,amount,currency,usd_amount,provider,method,purpose)
    VALUES(p_order,p_user,p_tier,p_interval,p_amount,p_currency,p_usd,p_provider,p_method,'gift');
  INSERT INTO public.gift_cards(order_id,purchaser_id,code,tier,interval)
    VALUES(p_order,p_user,p_code,p_tier,p_interval) RETURNING * INTO v_card;
  RETURN v_card;
END $$;
REVOKE ALL ON FUNCTION public.create_gift_card_order(uuid,text,text,text,text,numeric,text,numeric,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_gift_card_order(uuid,text,text,text,text,numeric,text,numeric,text,text) TO service_role;

CREATE SCHEMA IF NOT EXISTS billing_private;
CREATE OR REPLACE FUNCTION billing_private.redeem_gift_card(p_code text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, billing_private
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(trim(coalesce(p_code,'')), '\s+', '', 'g'));
  v_card public.gift_cards;
  v_end timestamptz;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in to redeem a gift card'; END IF;
  IF v_code !~ '^CEYO-[A-Z0-9]{5}-[A-Z0-9]{5}$' THEN RAISE EXCEPTION 'Enter a valid gift-card code'; END IF;
  SELECT g.* INTO v_card FROM public.gift_cards g
    JOIN public.payment_orders o ON o.id = g.order_id
    WHERE g.code = v_code AND g.status = 'paid' AND o.status = 'paid'
    FOR UPDATE OF g;
  IF NOT FOUND THEN RAISE EXCEPTION 'This gift card is invalid, unpaid, or already redeemed'; END IF;

  INSERT INTO public.subscriptions(user_id,plan,interval,provider,current_period_end,last_order_id)
    VALUES(v_uid,v_card.tier,v_card.interval,'gift',now() + CASE WHEN v_card.interval='yearly' THEN interval '1 year' ELSE interval '1 month' END,v_card.order_id)
  ON CONFLICT(user_id) DO UPDATE SET
    plan=EXCLUDED.plan, interval=EXCLUDED.interval, provider='gift', last_order_id=EXCLUDED.last_order_id,
    current_period_end=GREATEST(now(),public.subscriptions.current_period_end) + CASE WHEN EXCLUDED.interval='yearly' THEN interval '1 year' ELSE interval '1 month' END
  RETURNING current_period_end INTO v_end;

  UPDATE public.gift_cards SET status='redeemed', redeemed_by=v_uid, redeemed_at=now()
    WHERE id=v_card.id AND status='paid';
  RETURN jsonb_build_object('ok',true,'plan',v_card.tier,'interval',v_card.interval,'current_period_end',v_end);
END $$;

CREATE OR REPLACE FUNCTION public.redeem_gift_card(p_code text) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path = public, billing_private
AS $$ SELECT billing_private.redeem_gift_card(p_code); $$;
REVOKE ALL ON FUNCTION public.redeem_gift_card(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_gift_card(text) TO authenticated, service_role;
GRANT USAGE ON SCHEMA billing_private TO authenticated;
GRANT EXECUTE ON FUNCTION billing_private.redeem_gift_card(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.settle_payment_order(p_order text, p_ref text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE o public.payment_orders%ROWTYPE;
BEGIN
  UPDATE public.payment_orders SET status='paid',provider_ref=p_ref WHERE id=p_order AND status='pending' RETURNING * INTO o;
  IF NOT FOUND THEN RETURN false; END IF;
  IF o.purpose = 'gift' THEN
    UPDATE public.gift_cards SET status='paid' WHERE order_id=o.id AND status='pending';
    IF NOT FOUND THEN RAISE EXCEPTION 'Gift card could not be activated'; END IF;
    RETURN true;
  END IF;
  INSERT INTO public.subscriptions(user_id,plan,interval,provider,current_period_end,last_order_id)
    VALUES(o.user_id,o.tier,o.interval,o.provider,now()+CASE WHEN o.interval='yearly' THEN interval '1 year' ELSE interval '1 month' END,o.id)
  ON CONFLICT(user_id) DO UPDATE SET plan=EXCLUDED.plan,interval=EXCLUDED.interval,provider=EXCLUDED.provider,last_order_id=EXCLUDED.last_order_id,
    current_period_end=GREATEST(now(),subscriptions.current_period_end)+CASE WHEN EXCLUDED.interval='yearly' THEN interval '1 year' ELSE interval '1 month' END;
  RETURN true;
END $$;