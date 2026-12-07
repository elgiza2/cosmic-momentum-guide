-- Audit fix S3 (2026-12-07): RLS for the core tables.
--
-- These tables had NO migration at all (they were created outside
-- supabase/migrations, via Lovable / Supabase Studio), so their RLS state in
-- production could not be verified from code. This migration enables RLS and
-- adds owner-scoped policies for them. Every statement is guarded:
--   * nothing happens when a table does not exist (no-op, not an error),
--   * ALTER ... ENABLE ROW LEVEL SECURITY is a no-op when already enabled,
--   * each policy is created only when no policy of that name exists.
-- Safe to re-run.
--
-- Deliberately NOT included here:
--   * No CREATE TABLE statements. The live schemas (created outside
--     migrations) are the source of truth; a guessed CREATE TABLE could
--     diverge from production. If a table is missing in production, create it
--     from the live schema, not from this file.
--   * No bodies for the wallet RPCs save_wallet_once / wallet_encryption_key.
--     Their SQL lives only in production. The crypto wallet is removed from
--     the app in this same change; the RPCs and wallet tables are dead code
--     after it. Dashboard cleanup (drop wallet RPCs/tables after confirming
--     no user funds) is listed in the PR description.
--   * provider_api_keys gets RLS with NO policies: every code path reads it
--     through the service-role key (src/lib/keys/providerKey.server.ts), so
--     authenticated users must not read it at all.
--   * people_messages has no user_id column; access is by thread membership
--     (people_thread_members), so the member tables get minimal SELECT
--     policies too — otherwise the message policy's membership check would
--     always return empty.
--
-- House-rule conflict: the repo's Lovable block says not to add
-- supabase/migrations/. The user explicitly instructed the GitHub fix route
-- including these migrations, so this file was added on that instruction.
-- Lovable / the Supabase dashboard must still be used to VERIFY each table
-- exists and these policies are active (see the PR description).

-- agent_routines: owner-scoped. Also adds the time_zone column the routine
-- fix stores (create/update_routine); the code falls back gracefully when
-- the column is absent, so this is additive only.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'agent_routines') THEN
    EXECUTE 'ALTER TABLE public.agent_routines ADD COLUMN IF NOT EXISTS time_zone text';
    EXECUTE 'ALTER TABLE public.agent_routines ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'agent_routines' AND policyname = 'Owners manage their routines') THEN
      EXECUTE 'CREATE POLICY "Owners manage their routines" ON public.agent_routines FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
    END IF;
  END IF;
END $$;

-- agent_documents: owner-scoped (library files, published pages, hosted bots).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'agent_documents') THEN
    EXECUTE 'ALTER TABLE public.agent_documents ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'agent_documents' AND policyname = 'Owners manage their documents') THEN
      EXECUTE 'CREATE POLICY "Owners manage their documents" ON public.agent_documents FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
    END IF;
  END IF;
END $$;

-- vault_items: owner-scoped (Vault labels / contact metadata; passwords stay device-only).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'vault_items') THEN
    EXECUTE 'ALTER TABLE public.vault_items ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'vault_items' AND policyname = 'Owners manage their vault items') THEN
      EXECUTE 'CREATE POLICY "Owners manage their vault items" ON public.vault_items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
    END IF;
  END IF;
END $$;

-- wallet_operations: owner-scoped. Dead table after the crypto-wallet removal;
-- locked down here, dropped via dashboard cleanup (see PR description).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'wallet_operations') THEN
    EXECUTE 'ALTER TABLE public.wallet_operations ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallet_operations' AND policyname = 'Owners manage their wallet operations') THEN
      EXECUTE 'CREATE POLICY "Owners manage their wallet operations" ON public.wallet_operations FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
    END IF;
  END IF;
END $$;

-- conversations: owner-scoped (bot chat sessions).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'conversations') THEN
    EXECUTE 'ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'conversations' AND policyname = 'Owners manage their conversations') THEN
      EXECUTE 'CREATE POLICY "Owners manage their conversations" ON public.conversations FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
    END IF;
  END IF;
END $$;

-- messages: owner-scoped (all bot chat content).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'messages') THEN
    EXECUTE 'ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'messages' AND policyname = 'Owners manage their messages') THEN
      EXECUTE 'CREATE POLICY "Owners manage their messages" ON public.messages FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())';
    END IF;
  END IF;
END $$;

-- provider_api_keys: service-role only. RLS on, no policies: authenticated
-- users get no rows. All code access uses the service key.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'provider_api_keys') THEN
    EXECUTE 'ALTER TABLE public.provider_api_keys ENABLE ROW LEVEL SECURITY';
  END IF;
END $$;

-- people_threads: readable by its creator or any member. Writes go through
-- RPCs / service role, so no write policies are added here.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'people_threads') THEN
    EXECUTE 'ALTER TABLE public.people_threads ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'people_threads' AND policyname = 'Creators and members read threads') THEN
      EXECUTE 'CREATE POLICY "Creators and members read threads" ON public.people_threads FOR SELECT TO authenticated USING (created_by = auth.uid() OR EXISTS (SELECT 1 FROM public.people_thread_members m WHERE m.thread_id = people_threads.id AND m.user_id = auth.uid()))';
    END IF;
  END IF;
END $$;

-- people_thread_members: each user reads only their own memberships.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'people_thread_members') THEN
    EXECUTE 'ALTER TABLE public.people_thread_members ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'people_thread_members' AND policyname = 'Members read their own memberships') THEN
      EXECUTE 'CREATE POLICY "Members read their own memberships" ON public.people_thread_members FOR SELECT TO authenticated USING (user_id = auth.uid())';
    END IF;
  END IF;
END $$;

-- people_messages: thread members only. Sends/edits/deletes are restricted
-- to the sender's own rows; bot messages are written via service role (which
-- bypasses RLS).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'people_messages') THEN
    EXECUTE 'ALTER TABLE public.people_messages ENABLE ROW LEVEL SECURITY';
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'people_messages' AND policyname = 'Thread members read messages') THEN
      EXECUTE 'CREATE POLICY "Thread members read messages" ON public.people_messages FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.people_thread_members m WHERE m.thread_id = people_messages.thread_id AND m.user_id = auth.uid()))';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'people_messages' AND policyname = 'Thread members send messages') THEN
      EXECUTE 'CREATE POLICY "Thread members send messages" ON public.people_messages FOR INSERT TO authenticated WITH CHECK (sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.people_thread_members m WHERE m.thread_id = people_messages.thread_id AND m.user_id = auth.uid()))';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'people_messages' AND policyname = 'Senders edit their own messages') THEN
      EXECUTE 'CREATE POLICY "Senders edit their own messages" ON public.people_messages FOR UPDATE TO authenticated USING (sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.people_thread_members m WHERE m.thread_id = people_messages.thread_id AND m.user_id = auth.uid())) WITH CHECK (sender_id = auth.uid())';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'people_messages' AND policyname = 'Senders delete their own messages') THEN
      EXECUTE 'CREATE POLICY "Senders delete their own messages" ON public.people_messages FOR DELETE TO authenticated USING (sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.people_thread_members m WHERE m.thread_id = people_messages.thread_id AND m.user_id = auth.uid()))';
    END IF;
  END IF;
END $$;
