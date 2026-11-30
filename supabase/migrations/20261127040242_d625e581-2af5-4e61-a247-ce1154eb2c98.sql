ALTER TABLE public.payment_orders ADD COLUMN IF NOT EXISTS discount_percent integer NOT NULL DEFAULT 0 CHECK (discount_percent IN (0,50,60));
CREATE OR REPLACE FUNCTION public.subscription_discount(p_user uuid, p_interval text) RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT CASE WHEN p_interval <> 'monthly' THEN 0
 WHEN count(*) = 0 THEN 50
 WHEN count(*) = 1 AND bool_and("interval" = 'monthly') THEN 60 ELSE 0 END::integer
 FROM public.payment_orders WHERE user_id=p_user AND status='paid' AND method IS DISTINCT FROM 'trial_card';
$$;
REVOKE ALL ON FUNCTION public.subscription_discount(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.subscription_discount(uuid,text) TO service_role;
CREATE OR REPLACE FUNCTION public.create_kashier_promotional_order(p_user uuid,p_order text,p_tier text,p_interval text,p_full_usd numeric,p_full_egp numeric,p_method text) RETURNS public.payment_orders LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE discount integer; existing public.payment_orders; result public.payment_orders;
BEGIN
 IF p_tier NOT IN ('plus','pro','ultra') OR p_interval NOT IN ('monthly','yearly') OR p_method NOT IN ('card','wallet','card_renewal') OR p_full_usd<=0 OR p_full_egp<=0 THEN RAISE EXCEPTION 'Invalid payment request'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('subscription-promotion:' || p_user::text,0));
 SELECT * INTO existing FROM public.payment_orders WHERE user_id=p_user AND provider='kashier' AND status='pending' AND discount_percent>0 ORDER BY created_at LIMIT 1 FOR UPDATE;
 IF FOUND THEN
   IF existing.tier=p_tier AND existing."interval"=p_interval AND existing.method=p_method THEN RETURN existing; END IF;
   RAISE EXCEPTION 'Please complete your pending discounted payment first';
 END IF;
 discount := public.subscription_discount(p_user,p_interval);
 INSERT INTO public.payment_orders(id,user_id,tier,"interval",amount,currency,usd_amount,provider,method,discount_percent)
 VALUES(p_order,p_user,p_tier,p_interval,ceil(p_full_egp*(100-discount)/100),'EGP',round(p_full_usd*(100-discount)/100,2),'kashier',p_method,discount) RETURNING * INTO result;
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.create_kashier_promotional_order(uuid,text,text,text,numeric,numeric,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_kashier_promotional_order(uuid,text,text,text,numeric,numeric,text) TO service_role;