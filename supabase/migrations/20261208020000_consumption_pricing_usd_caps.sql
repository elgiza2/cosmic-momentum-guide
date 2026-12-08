-- ============================================================================
-- Ceyo pricing backend: CONSUMPTION model (internal daily USD caps)
-- Date: 2026-12-08. Replaces the token-limit approach (PR #8's daily token
-- counts and the prepared 20261208015100 token migration, which was never
-- applied). App code (branch fix/consumption-pricing, src/lib/payments/
-- plans.ts) already implements this model; this migration is the DB side.
--
-- *** PLACEHOLDER CAPS — DO NOT APPLY TO PRODUCTION AS-IS ***
-- Hamza confirmed the model must be consumption-based, NOT credits and NOT
-- a fixed public number ("عايزه استهلاك مش كريدت أو عدد محدد", "خليها مش
-- معلنه"). The exact caps are NOT confirmed yet. The four values in
-- plan_daily_usd_limit() below are placeholders (free $2 / Plus $10 /
-- Pro $30 / Ultra $60 per day). Replace them with the confirmed numbers
-- and only then apply. The caps are INTERNAL: the app never shows a dollar
-- amount or a token count, only a usage percentage and a friendly
-- "renews tomorrow" message.
--
-- Structure in this file (applies regardless of the final numbers):
--   * hasAccess = USD spent today < plan daily USD cap, for EVERY plan
--     (paid plans are capped too — the meter is real consumption cost)
--   * one metered operation costs $0.01 (stepUsd); charge_agent_usage
--     debits agent_usage_balances atomically per operation key and UPSERTS
--     the day's balance row (the old code only debited when a row already
--     existed, so the cap never bound for users without one)
--   * usage is recorded for all plans (record_trial_tokens, analytics only)
--   * the 3-day trial window trigger is dropped; the trial-card functions
--     (begin/start_card_trial) are retired to safe no-ops
--   * no function below reads public.agent_trials or grants any trial
-- Legacy names are kept (trial_token_usage table, record_trial_tokens,
-- my_trial_tokens_today) because the app calls them; they are now
-- per-plan daily counters, not trial counters.
-- Legacy JSON fields tokensToday/tokenLimit are still returned by
-- agent_usage_status for old clients; tokenLimit is null (there is no
-- token limit anymore) and the app never gates on either field.
--
-- HOW TO APPLY (once caps are confirmed; Supabase dashboard, project
-- Ceyo / kcrssdgsefhpzoidlhhm): Dashboard -> SQL Editor -> paste this
-- whole file -> Run. It drops ONLY the 8 listed RPCs (all overloads, by
-- oid) and the old plan_daily_token_limit helper, then recreates them, so
-- it works regardless of the old functions' argument order. If DROP fails,
-- something else in the DB depends on a listed function; the script stops
-- and nothing is half-applied.
--
-- NOTE (house rule): repo AGENTS.md says "Do not add or edit
-- supabase/migrations/. Ask Lovable to change the schema." This file was
-- written by direct instruction of the task owner (consumption rework,
-- Dec 8 2026) because there is no other execution path; apply it via the
-- dashboard SQL editor as above, do not hand it to Lovable.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Helpers (internal; not called by the app)
-- ---------------------------------------------------------------------------

-- Internal daily USD consumption cap for a plan name; unknown/empty plans
-- get the free cap. PLACEHOLDER values until Hamza confirms the real caps.
create or replace function public.plan_daily_usd_limit(p_plan text)
returns numeric
language sql immutable
set search_path = public
as $$
  select case lower(coalesce(p_plan, 'free'))
    when 'plus'  then 10::numeric -- PLACEHOLDER, not final
    when 'pro'   then 30::numeric -- PLACEHOLDER, not final
    when 'ultra' then 60::numeric -- PLACEHOLDER, not final
    else 2::numeric              -- PLACEHOLDER, not final
  end;
$$;

-- Remove the superseded token-limit helper (from the prepared token
-- migration, in case it was ever applied to a dev database). No-op live.
drop function if exists public.plan_daily_token_limit(text);

-- Active paid plan for a user from public.subscriptions; 'free' otherwise.
-- Active = latest subscription whose current_period_end is in the future.
create or replace function public._plan_for_user(p_user_id uuid)
returns text
language sql stable security definer
set search_path = public
as $$
  select coalesce((
    select lower(s.plan)
    from public.subscriptions s
    where s.user_id = p_user_id
      and s.current_period_end > now()
    order by s.current_period_end desc
    limit 1
  ), 'free');
$$;

-- Tokens recorded today (UTC date) for a user, from public.trial_token_usage.
-- Analytics only; gating never uses tokens anymore.
create or replace function public._tokens_today_for_user(p_user_id uuid)
returns integer
language sql stable security definer
set search_path = public
as $$
  select coalesce((
    select t.tokens
    from public.trial_token_usage t
    where t.user_id = p_user_id
      and t.usage_day = (now() at time zone 'utc')::date
  ), 0);
$$;

-- USD spent today (UTC date) for a user, from public.agent_usage_balances.
-- max() guards against legacy duplicate rows; 0 when no row exists yet.
create or replace function public._spent_usd_today_for_user(p_user_id uuid)
returns numeric
language sql stable security definer
set search_path = public
as $$
  select coalesce((
    select max(b.spent_usd)
    from public.agent_usage_balances b
    where b.user_id = p_user_id
      and b.usage_day = (now() at time zone 'utc')::date
  ), 0);
$$;

-- ---------------------------------------------------------------------------
-- Drop the old trial-model RPCs (every overload), then recreate them below.
-- All app callers use NAMED arguments, so the recreated argument order
-- (matching the call sites) is what matters, not the old order.
-- ---------------------------------------------------------------------------
do $$
declare
  r record;
  fn text;
begin
  foreach fn in array array[
    'agent_usage_status', 'charge_agent_usage', 'record_trial_tokens',
    'ensure_agent_trial', 'ensure_my_agent_trial', 'my_trial_tokens_today',
    'begin_card_trial', 'start_card_trial'
  ] loop
    for r in
      select p.oid
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = fn
    loop
      execute 'drop function ' || r.oid::regprocedure;
    end loop;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- agent_usage_status() — called by the app (user client + server) before
-- gating any agent work. Returns the JSON the app's zod schema expects.
-- hasAccess = spent today < plan daily USD cap (ALL plans, paid included).
-- allowanceUsd is the cap itself, so old clients' percentage math
-- (spent / allowance) keeps working without a code change.
-- ---------------------------------------------------------------------------
create function public.agent_usage_status()
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_uid     uuid    := auth.uid();
  v_plan    text;
  v_paid    boolean;
  v_tokens  integer;
  v_cap     numeric;
  v_spent   numeric;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  v_plan   := public._plan_for_user(v_uid);
  v_paid   := v_plan <> 'free';
  v_tokens := public._tokens_today_for_user(v_uid);
  v_cap    := public.plan_daily_usd_limit(v_plan);
  v_spent  := public._spent_usd_today_for_user(v_uid);

  return jsonb_build_object(
    'plan',         v_plan,
    'isPaid',       v_paid,
    'hasAccess',    v_spent < v_cap,
    'trialActive',  false,
    'trialEndsAt',  null,
    'trialUsed',    true,
    'tokensToday',  v_tokens,
    'tokenLimit',   null,
    'allowanceUsd', v_cap,
    'spentUsd',     v_spent,
    'remainingUsd', greatest(v_cap - v_spent, 0),
    'stepUsd',      0.01
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- charge_agent_usage(p_user_id, p_operation_key) — called with the service
-- role before a model step. Enforces the per-plan daily USD cap for ALL
-- plans (paid included) and is idempotent per operation key. One metered
-- operation costs $0.01. The day's balance row is UPSERTED (created when
-- missing) so the cap binds from the very first operation; the old code
-- only debited when a row already existed, so users without a row were
-- never capped. A per-user-day advisory lock serializes concurrent
-- charges so two simultaneous steps cannot both slip under the cap.
-- Returns {"ok": true} or {"ok": false, "code": "daily_limit"}.
-- ---------------------------------------------------------------------------
create function public.charge_agent_usage(p_user_id uuid, p_operation_key text)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_plan  text;
  v_cap   numeric;
  v_spent numeric;
  v_today date := (now() at time zone 'utc')::date;
begin
  -- Idempotency: an operation key already charged succeeds without charging twice.
  if exists (
    select 1 from public.agent_usage_operations o
    where o.user_id = p_user_id and o.operation_key = p_operation_key
  ) then
    return jsonb_build_object('ok', true);
  end if;

  -- Serialize charges for this user-day; released at transaction end.
  perform pg_advisory_xact_lock(
    hashtext('ceyo_charge'),
    hashtext(p_user_id::text || ':' || v_today::text)
  );

  v_plan  := public._plan_for_user(p_user_id);
  v_cap   := public.plan_daily_usd_limit(v_plan);
  v_spent := public._spent_usd_today_for_user(p_user_id);

  if v_spent >= v_cap then
    return jsonb_build_object('ok', false, 'code', 'daily_limit');
  end if;

  insert into public.agent_usage_operations (user_id, operation_key, amount_usd)
  values (p_user_id, p_operation_key, 0.01);

  -- Debit the USD ledger; create today's row when it does not exist yet.
  update public.agent_usage_balances b
  set spent_usd = b.spent_usd + 0.01, allowance_usd = v_cap, updated_at = now()
  where b.user_id = p_user_id and b.usage_day = v_today;

  if not found then
    begin
      insert into public.agent_usage_balances (user_id, usage_day, allowance_usd, spent_usd)
      values (p_user_id, v_today, v_cap, 0.01);
    exception
      when unique_violation then
        update public.agent_usage_balances b
        set spent_usd = b.spent_usd + 0.01, allowance_usd = v_cap, updated_at = now()
        where b.user_id = p_user_id and b.usage_day = v_today;
    end;
  end if;

  return jsonb_build_object('ok', true);
exception
  when unique_violation then
    -- Concurrent duplicate of the same operation key: already charged.
    return jsonb_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- record_trial_tokens(p_user, p_tokens) — legacy name kept (the app calls
-- it). Records a model step's tokens toward the daily counters, for ALL
-- plans. Analytics only: gating is on USD, never on tokens. No trial
-- check, no paid bypass.
-- ---------------------------------------------------------------------------
create function public.record_trial_tokens(p_user uuid, p_tokens integer)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
begin
  if p_tokens is null or p_tokens <= 0 then
    return;
  end if;

  update public.trial_token_usage
  set tokens = tokens + p_tokens, updated_at = now()
  where user_id = p_user and usage_day = v_today;

  if not found then
    begin
      insert into public.trial_token_usage (user_id, usage_day, tokens)
      values (p_user, v_today, p_tokens);
    exception
      when unique_violation then
        update public.trial_token_usage
        set tokens = tokens + p_tokens, updated_at = now()
        where user_id = p_user and usage_day = v_today;
    end;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- my_trial_tokens_today() — legacy name kept. Today's UTC-date token total
-- for the caller. Analytics only; no trial logic.
-- ---------------------------------------------------------------------------
create function public.my_trial_tokens_today()
returns integer
language sql stable security definer
set search_path = public
as $$
  select public._tokens_today_for_user(auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- ensure_agent_trial / ensure_my_agent_trial — dead since the trial was
-- removed; no callers in the app or edge functions. Safe no-ops that
-- grant nothing. Kept (not dropped) so any unknown caller fails soft.
-- ---------------------------------------------------------------------------
create function public.ensure_agent_trial(p_user_id uuid)
returns text
language sql stable security definer
set search_path = public
as $$
  select 'trial_removed'::text;
$$;

create function public.ensure_my_agent_trial()
returns text
language sql stable security definer
set search_path = public
as $$
  select 'trial_removed'::text;
$$;

-- ---------------------------------------------------------------------------
-- begin_card_trial / start_card_trial — Kashier trial-card flow, retired.
-- begin_card_trial has NO callers anywhere. start_card_trial is still
-- referenced by the Kashier webhook (legacy in-flight trial_card orders
-- only; nothing creates trial_card orders anymore), so it stays as a
-- safe no-op returning false: the webhook still returns 200, no trial
-- is granted, no card is stored. If a delayed legacy webhook ever fires,
-- its card simply never gets stored and its first charge is never
-- scheduled — that needs manual support handling, not a code path.
-- ---------------------------------------------------------------------------
create function public.begin_card_trial(
  p_user uuid, p_tier text, p_interval text, p_amount numeric, p_order text
)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select false;
$$;

create function public.start_card_trial(
  p_order text, p_token text, p_agreement text, p_masked text
)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select false;
$$;

-- ---------------------------------------------------------------------------
-- Drop the 3-day trial window trigger (it stamped agent_trials rows with
-- a 3-day window). Drops it from whatever table carries it, plus its
-- trigger function when nothing else uses it. agent_trials rows are left
-- untouched as history; nothing reads them anymore.
-- ---------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select tgname, tgrelid::regclass as tbl
    from pg_trigger
    where tgname = 'agent_trials_fix_window' and not tgisinternal
  loop
    execute 'drop trigger ' || quote_ident(r.tgname) || ' on ' || r.tbl;
  end loop;

  for r in
    select p.oid, p.proname
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'agent_trials_fix_window'
  loop
    if not exists (select 1 from pg_trigger t where t.tgfoid = r.oid) then
      execute 'drop function public.' || quote_ident(r.proname) || '()';
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Idempotency guards: one row per (user, operation key) for charges, and
-- one balance row per (user, day) for the ledger. Each index is created
-- only when the table has no duplicate keys today.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from public.agent_usage_operations
    group by user_id, operation_key having count(*) > 1
  ) then
    create unique index if not exists agent_usage_operations_user_key_uidx
      on public.agent_usage_operations (user_id, operation_key);
  end if;

  if not exists (
    select 1 from public.agent_usage_balances
    group by user_id, usage_day having count(*) > 1
  ) then
    create unique index if not exists agent_usage_balances_user_day_uidx
      on public.agent_usage_balances (user_id, usage_day);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Grants. agent_usage_status is user-facing (authenticated + service role).
-- charge/record take arbitrary user ids and are service-role only.
-- Helpers are locked down: only the security-definer wrappers call them.
-- ---------------------------------------------------------------------------
revoke execute on function public.agent_usage_status() from public;
grant execute on function public.agent_usage_status() to authenticated, service_role;

revoke execute on function public.charge_agent_usage(uuid, text) from public;
grant execute on function public.charge_agent_usage(uuid, text) to service_role;

revoke execute on function public.record_trial_tokens(uuid, integer) from public;
grant execute on function public.record_trial_tokens(uuid, integer) to service_role;

revoke execute on function public.my_trial_tokens_today() from public;
grant execute on function public.my_trial_tokens_today() to authenticated, service_role;

revoke execute on function public.ensure_agent_trial(uuid) from public;
grant execute on function public.ensure_agent_trial(uuid) to authenticated, service_role;

revoke execute on function public.ensure_my_agent_trial() from public;
grant execute on function public.ensure_my_agent_trial() to authenticated, service_role;

revoke execute on function public.begin_card_trial(uuid, text, text, numeric, text) from public;
grant execute on function public.begin_card_trial(uuid, text, text, numeric, text) to authenticated, service_role;

revoke execute on function public.start_card_trial(text, text, text, text) from public;
grant execute on function public.start_card_trial(text, text, text, text) to authenticated, service_role;

revoke execute on function public._plan_for_user(uuid) from public;
revoke execute on function public._tokens_today_for_user(uuid) from public;
revoke execute on function public._spent_usd_today_for_user(uuid) from public;

-- ---------------------------------------------------------------------------
-- VERIFICATION (run AFTER applying, in the SQL editor, as a signed-in user;
-- replace <USER_UUID> with a real user id, and <PLAN> with free/plus/pro/
-- ultra as needed). Expected results are in the comments.
-- ---------------------------------------------------------------------------
-- 1. Caps are the placeholders (change these numbers when caps are confirmed):
--    select public.plan_daily_usd_limit('free');   -- 2
--    select public.plan_daily_usd_limit('plus');   -- 10
--    select public.plan_daily_usd_limit('pro');    -- 30
--    select public.plan_daily_usd_limit('ultra');  -- 60
--    select public.plan_daily_usd_limit(null);     -- 2 (unknown -> free)
-- 2. Status shape (signed in as the user; status must be hasAccess true
--    with spentUsd 0 on a fresh day, allowanceUsd = the plan cap):
--    select public.agent_usage_status();
-- 3. Charge enforces the cap (service role / SQL editor as postgres):
--    select public.charge_agent_usage('<USER_UUID>', 'verify-' || gen_random_uuid()::text);
--      -- {"ok": true} and a new agent_usage_balances row for today appears
--      -- with spent_usd 0.01; repeat the call with the SAME operation key
--      -- and spent_usd must NOT increase (idempotent).
-- 4. Cap binds (service role): set the user's balance row to the cap, then
--    charge with a fresh key — expect {"ok": false, "code": "daily_limit"}:
--    update public.agent_usage_balances set spent_usd = public.plan_daily_usd_limit('<PLAN>')
--      where user_id = '<USER_UUID>' and usage_day = (now() at time zone 'utc')::date;
--    select public.charge_agent_usage('<USER_UUID>', 'verify-cap-' || gen_random_uuid()::text);
--    -- then reset the test row: update ... set spent_usd = 0 where ...
-- 5. Trial functions are dead (signed in as the user):
--    select public.ensure_my_agent_trial();  -- 'trial_removed'
--    select public.begin_card_trial(gen_random_uuid(), 'plus', 'monthly', 20, 'verify');  -- false
-- 6. Old token helper is gone:
--    select count(*) from pg_proc where proname = 'plan_daily_token_limit';  -- 0
