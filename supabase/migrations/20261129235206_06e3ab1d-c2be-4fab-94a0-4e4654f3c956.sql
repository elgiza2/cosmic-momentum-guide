alter table public.referral_marketers alter column telegram_username set default '';

alter table public.agent_memories add column if not exists kind text not null default 'fact';

create table if not exists public.bot_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  bot_id uuid not null references public.bots(id) on delete cascade,
  name text not null,
  description text not null default '',
  instructions text not null default '',
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bot_skills_bot_idx on public.bot_skills(bot_id);
alter table public.bot_skills enable row level security;
grant select, insert, update, delete on public.bot_skills to authenticated;
create policy "Owners manage their bot skills" on public.bot_skills for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.bots b where b.id = bot_id and b.owner_id = auth.uid()));
create trigger bot_skills_touch before update on public.bot_skills for each row execute function public.update_updated_at_column();