alter table public.referral_marketers add column if not exists owner_id uuid unique references auth.users(id) on delete cascade;
alter table public.referral_marketers alter column share_percent set default 50;
update public.referral_marketers set share_percent = 50 where share_percent is distinct from 50;

create or replace function public.my_referral_summary()
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c text; uname text; pct numeric; earnings jsonb;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select code, share_percent into c, pct from referral_marketers where owner_id = uid;
  if c is null then
    select lower(regexp_replace(coalesce(username,''), '[^a-zA-Z0-9]', '', 'g')) into uname from profiles where id = uid;
    if uname ~ '^[a-z0-9]{2,32}$' and not exists (select 1 from referral_marketers where code = uname) then c := uname;
    else c := 'u' || substr(replace(uid::text, '-', ''), 1, 11); end if;
    insert into referral_marketers(code, share_percent, owner_id) values (c, 50, uid)
      on conflict (owner_id) do nothing;
    select code, share_percent into c, pct from referral_marketers where owner_id = uid;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('currency', currency, 'total', total, 'share', round(total * pct / 100, 2))), '[]'::jsonb)
    into earnings from (select coalesce(currency,'?') currency, sum(amount) total from referral_events where code = c and event = 'payment' group by 1) t;
  return jsonb_build_object(
    'code', c, 'percent', pct,
    'signups', (select count(*) from profiles where referred_by = c),
    'paid', (select count(*) from referral_events where code = c and event = 'payment'),
    'earnings', earnings);
end $$;
revoke all on function public.my_referral_summary() from public, anon;
grant execute on function public.my_referral_summary() to authenticated;