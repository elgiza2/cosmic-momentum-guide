CREATE SCHEMA IF NOT EXISTS device_private;
REVOKE ALL ON SCHEMA device_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA device_private TO authenticated;
ALTER FUNCTION public.my_device_sessions() SET SCHEMA device_private;
CREATE FUNCTION public.my_device_sessions()
RETURNS TABLE (id uuid, user_agent text, created_at timestamptz, last_active_at timestamptz, is_current boolean)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$ SELECT * FROM device_private.my_device_sessions(); $$;
REVOKE ALL ON FUNCTION public.my_device_sessions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_device_sessions() TO authenticated;