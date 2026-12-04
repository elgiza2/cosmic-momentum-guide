-- Idempotent: public.content_reports already exists in the shared database; this is safe to re-run.
CREATE TABLE IF NOT EXISTS public.content_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
 message_id text,
 bot_id text,
 session_id text,
 content_type text DEFAULT 'message' CHECK (content_type IN ('message','image','video','file','page')),
 content_excerpt text CHECK (char_length(content_excerpt) <= 500),
 reason text NOT NULL CHECK (reason IN ('offensive','sexual','violent','harassment','misinformation','other')),
 details text CHECK (char_length(details) <= 1000),
 created_at timestamptz DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewing','resolved','dismissed'))
);
GRANT INSERT, SELECT ON public.content_reports TO authenticated;
GRANT ALL ON public.content_reports TO service_role;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='content_reports' AND policyname='Reporters submit own reports') THEN
    CREATE POLICY "Reporters submit own reports" ON public.content_reports FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='content_reports' AND policyname='Reporters read own reports') THEN
    CREATE POLICY "Reporters read own reports" ON public.content_reports FOR SELECT TO authenticated USING (user_id = auth.uid());
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS content_reports_user_id_idx ON public.content_reports(user_id);
DROP TRIGGER IF EXISTS content_reports_updated_at ON public.content_reports;
CREATE TRIGGER content_reports_updated_at BEFORE UPDATE ON public.content_reports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
