ALTER TABLE public.agent_browser_contexts
  ADD COLUMN IF NOT EXISTS session_id text,
  ADD COLUMN IF NOT EXISTS session_provider text,
  ADD COLUMN IF NOT EXISTS session_connect_url text,
  ADD COLUMN IF NOT EXISTS session_live_url text,
  ADD COLUMN IF NOT EXISTS session_expires_at timestamptz;