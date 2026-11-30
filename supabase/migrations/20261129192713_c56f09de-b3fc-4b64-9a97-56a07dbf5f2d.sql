ALTER TABLE public.agent_routines ADD COLUMN IF NOT EXISTS schedule_anchor_at timestamptz;
UPDATE public.agent_routines SET schedule_anchor_at = next_run_at WHERE schedule_anchor_at IS NULL;