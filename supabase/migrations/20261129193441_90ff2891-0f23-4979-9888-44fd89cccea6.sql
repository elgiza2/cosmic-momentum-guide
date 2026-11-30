CREATE TABLE public.agent_sandboxes (
  conversation_id uuid PRIMARY KEY REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  sandbox_id text NOT NULL,
  access_token text,
  domain text NOT NULL DEFAULT 'e2b.app',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.agent_sandboxes TO service_role;
ALTER TABLE public.agent_sandboxes ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER update_agent_sandboxes_updated_at BEFORE UPDATE ON public.agent_sandboxes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();