CREATE OR REPLACE FUNCTION public.my_device_sessions()
RETURNS TABLE (id uuid, user_agent text, created_at timestamptz, last_active_at timestamptz, is_current boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  RETURN QUERY SELECT s.id, s.user_agent, s.created_at, COALESCE(s.refreshed_at AT TIME ZONE 'UTC', s.updated_at, s.created_at),
    s.id::text = COALESCE(auth.jwt()->>'session_id', '')
  FROM auth.sessions s WHERE s.user_id = auth.uid() AND (s.not_after IS NULL OR s.not_after > now())
  ORDER BY (s.id::text = COALESCE(auth.jwt()->>'session_id', '')) DESC, COALESCE(s.refreshed_at AT TIME ZONE 'UTC', s.updated_at, s.created_at) DESC LIMIT 100;
END; $$;
REVOKE ALL ON FUNCTION public.my_device_sessions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_device_sessions() TO authenticated;