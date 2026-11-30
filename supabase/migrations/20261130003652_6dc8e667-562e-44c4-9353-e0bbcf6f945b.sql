ALTER FUNCTION public.is_people_group_manager(uuid) SECURITY INVOKER;

ALTER FUNCTION public.update_people_group_controls(uuid,text,text,text,boolean,boolean) SET SCHEMA people_private;
ALTER FUNCTION public.preview_people_public_group(text) SET SCHEMA people_private;
ALTER FUNCTION public.join_people_public_group(text) SET SCHEMA people_private;
ALTER FUNCTION public.review_people_join_request(uuid,uuid,boolean) SET SCHEMA people_private;
ALTER FUNCTION public.set_people_member_role(uuid,uuid,text) SET SCHEMA people_private;
ALTER FUNCTION public.remove_people_member(uuid,uuid) SET SCHEMA people_private;
ALTER FUNCTION public.remove_people_bot(uuid,uuid) SET SCHEMA people_private;

CREATE OR REPLACE FUNCTION public.update_people_group_controls(p_thread uuid,p_name text,p_avatar text,p_username text,p_add_members_locked boolean,p_join_requires_approval boolean)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$
  SELECT people_private.update_people_group_controls(p_thread,p_name,p_avatar,p_username,p_add_members_locked,p_join_requires_approval);
$$;
CREATE OR REPLACE FUNCTION public.preview_people_public_group(p_username text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
  SELECT people_private.preview_people_public_group(p_username);
$$;
CREATE OR REPLACE FUNCTION public.join_people_public_group(p_username text)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$
  SELECT people_private.join_people_public_group(p_username);
$$;
CREATE OR REPLACE FUNCTION public.review_people_join_request(p_thread uuid,p_user uuid,p_approve boolean)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$
  SELECT people_private.review_people_join_request(p_thread,p_user,p_approve);
$$;
CREATE OR REPLACE FUNCTION public.set_people_member_role(p_thread uuid,p_user uuid,p_role text)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$
  SELECT people_private.set_people_member_role(p_thread,p_user,p_role);
$$;
CREATE OR REPLACE FUNCTION public.remove_people_member(p_thread uuid,p_user uuid)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$
  SELECT people_private.remove_people_member(p_thread,p_user);
$$;
CREATE OR REPLACE FUNCTION public.remove_people_bot(p_thread uuid,p_bot uuid)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$
  SELECT people_private.remove_people_bot(p_thread,p_bot);
$$;

GRANT USAGE ON SCHEMA people_private TO authenticated;
GRANT EXECUTE ON FUNCTION people_private.update_people_group_controls(uuid,text,text,text,boolean,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION people_private.preview_people_public_group(text) TO authenticated;
GRANT EXECUTE ON FUNCTION people_private.join_people_public_group(text) TO authenticated;
GRANT EXECUTE ON FUNCTION people_private.review_people_join_request(uuid,uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION people_private.set_people_member_role(uuid,uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION people_private.remove_people_member(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION people_private.remove_people_bot(uuid,uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.update_people_group_controls(uuid,text,text,text,boolean,boolean) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.preview_people_public_group(text) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.join_people_public_group(text) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.review_people_join_request(uuid,uuid,boolean) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.set_people_member_role(uuid,uuid,text) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.remove_people_member(uuid,uuid) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.remove_people_bot(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.update_people_group_controls(uuid,text,text,text,boolean,boolean) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.preview_people_public_group(text) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.join_people_public_group(text) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.review_people_join_request(uuid,uuid,boolean) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.set_people_member_role(uuid,uuid,text) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.remove_people_member(uuid,uuid) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.remove_people_bot(uuid,uuid) TO authenticated,service_role;

CREATE INDEX IF NOT EXISTS people_group_join_requests_user_idx ON public.people_group_join_requests(user_id);
CREATE INDEX IF NOT EXISTS people_group_join_requests_reviewed_by_idx ON public.people_group_join_requests(reviewed_by);
