ALTER TABLE public.people_threads
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS add_members_locked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS join_requires_approval boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS people_threads_username_unique
  ON public.people_threads (username) WHERE username IS NOT NULL;
ALTER TABLE public.people_threads
  ADD CONSTRAINT people_threads_username_format CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,20}$');

CREATE TABLE public.people_group_join_requests (
  thread_id uuid NOT NULL REFERENCES public.people_threads(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (thread_id, user_id)
);
GRANT SELECT ON public.people_group_join_requests TO authenticated;
GRANT ALL ON public.people_group_join_requests TO service_role;
ALTER TABLE public.people_group_join_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Requesters and group managers can read join requests"
  ON public.people_group_join_requests FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM public.people_thread_members m
      WHERE m.thread_id = people_group_join_requests.thread_id
        AND m.user_id = auth.uid() AND m.role IN ('owner','admin')
    )
  );
CREATE TRIGGER update_people_group_join_requests_updated_at
  BEFORE UPDATE ON public.people_group_join_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.is_people_group_manager(p_thread uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.people_thread_members
    WHERE thread_id = p_thread AND user_id = auth.uid() AND role IN ('owner','admin')
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_people_group_manager(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_people_group_manager(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_people_group_controls(
  p_thread uuid, p_name text, p_avatar text, p_username text,
  p_add_members_locked boolean, p_join_requires_approval boolean
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); normalized text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF length(trim(coalesce(p_name,''))) = 0 THEN RAISE EXCEPTION 'Group name required'; END IF;
  normalized := nullif(lower(trim(leading '@' from trim(coalesce(p_username,'')))), '');
  IF normalized IS NOT NULL AND normalized !~ '^[a-z0-9_]{3,20}$' THEN
    RAISE EXCEPTION 'Username must be 3–20 lowercase letters, numbers or _';
  END IF;
  UPDATE public.people_threads SET
    name = left(trim(p_name),80), avatar_url = p_avatar, username = normalized,
    add_members_locked = coalesce(p_add_members_locked,false),
    join_requires_approval = coalesce(p_join_requires_approval,false), updated_at = now()
  WHERE id = p_thread AND kind = 'group' AND created_by = me;
  IF NOT FOUND THEN RAISE EXCEPTION 'Only the group owner can edit these controls'; END IF;
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION 'This group username is taken';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.update_people_group_controls(uuid,text,text,text,boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_people_group_controls(uuid,text,text,text,boolean,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.preview_people_public_group(p_username text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.people_threads; normalized text; request_status text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  normalized := lower(trim(leading '@' from trim(coalesce(p_username,''))));
  SELECT * INTO t FROM public.people_threads WHERE kind = 'group' AND username = normalized;
  IF t.id IS NULL THEN RETURN NULL; END IF;
  SELECT status INTO request_status FROM public.people_group_join_requests
    WHERE thread_id = t.id AND user_id = auth.uid();
  RETURN jsonb_build_object(
    'name',t.name,'description',t.description,'avatarUrl',t.avatar_url,
    'memberCount',(SELECT count(*) FROM public.people_thread_members WHERE thread_id=t.id),
    'requiresApproval',t.join_requires_approval,
    'isMember',EXISTS(SELECT 1 FROM public.people_thread_members WHERE thread_id=t.id AND user_id=auth.uid()),
    'requestStatus',request_status
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.preview_people_public_group(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.preview_people_public_group(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.join_people_public_group(p_username text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); t public.people_threads; normalized text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  normalized := lower(trim(leading '@' from trim(coalesce(p_username,''))));
  SELECT * INTO t FROM public.people_threads WHERE kind = 'group' AND username = normalized FOR UPDATE;
  IF t.id IS NULL THEN RAISE EXCEPTION 'Group not found'; END IF;
  IF EXISTS(SELECT 1 FROM public.people_thread_members WHERE thread_id=t.id AND user_id=me) THEN
    RETURN jsonb_build_object('status','joined','threadId',t.id);
  END IF;
  IF t.join_requires_approval THEN
    INSERT INTO public.people_group_join_requests(thread_id,user_id,status,reviewed_by,reviewed_at)
      VALUES(t.id,me,'pending',NULL,NULL)
    ON CONFLICT(thread_id,user_id) DO UPDATE SET status='pending',reviewed_by=NULL,reviewed_at=NULL,updated_at=now();
    RETURN jsonb_build_object('status','pending','threadId',t.id);
  END IF;
  INSERT INTO public.people_thread_members(thread_id,user_id,role) VALUES(t.id,me,'member') ON CONFLICT DO NOTHING;
  DELETE FROM public.people_group_join_requests WHERE thread_id=t.id AND user_id=me;
  RETURN jsonb_build_object('status','joined','threadId',t.id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.join_people_public_group(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_people_public_group(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.review_people_join_request(p_thread uuid, p_user uuid, p_approve boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_people_group_manager(p_thread) THEN RAISE EXCEPTION 'Only owners and admins can review requests'; END IF;
  UPDATE public.people_group_join_requests SET
    status=CASE WHEN p_approve THEN 'approved' ELSE 'declined' END,
    reviewed_by=auth.uid(),reviewed_at=now(),updated_at=now()
  WHERE thread_id=p_thread AND user_id=p_user AND status='pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Join request not found'; END IF;
  IF p_approve THEN
    INSERT INTO public.people_thread_members(thread_id,user_id,role) VALUES(p_thread,p_user,'member') ON CONFLICT DO NOTHING;
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.review_people_join_request(uuid,uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_people_join_request(uuid,uuid,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_people_member_role(p_thread uuid, p_user uuid, p_role text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_role NOT IN ('admin','member') THEN RAISE EXCEPTION 'Invalid role'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.people_threads WHERE id=p_thread AND created_by=auth.uid()) THEN
    RAISE EXCEPTION 'Only the group owner can appoint admins';
  END IF;
  UPDATE public.people_thread_members SET role=p_role
    WHERE thread_id=p_thread AND user_id=p_user AND role<>'owner';
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_people_member_role(uuid,uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_people_member_role(uuid,uuid,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.remove_people_member(p_thread uuid, p_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor_owner boolean; target_role text;
BEGIN
  IF NOT public.is_people_group_manager(p_thread) THEN RAISE EXCEPTION 'Only owners and admins can remove members'; END IF;
  SELECT created_by=auth.uid() INTO actor_owner FROM public.people_threads WHERE id=p_thread;
  SELECT role INTO target_role FROM public.people_thread_members WHERE thread_id=p_thread AND user_id=p_user;
  IF target_role IS NULL THEN RETURN; END IF;
  IF target_role='owner' OR (NOT actor_owner AND target_role='admin') THEN
    RAISE EXCEPTION 'You cannot remove this member';
  END IF;
  DELETE FROM public.people_thread_members WHERE thread_id=p_thread AND user_id=p_user;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.remove_people_member(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remove_people_member(uuid,uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.remove_people_bot(p_thread uuid, p_bot uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_people_group_manager(p_thread) THEN RAISE EXCEPTION 'Only owners and admins can remove bots'; END IF;
  DELETE FROM public.people_thread_bots WHERE thread_id=p_thread AND bot_id=p_bot;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.remove_people_bot(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remove_people_bot(uuid,uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.add_people_member(p_thread uuid, p_username text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid; locked boolean;
BEGIN
  IF NOT public.is_people_member(p_thread) THEN RAISE EXCEPTION 'Not a member'; END IF;
  IF (SELECT kind FROM public.people_threads WHERE id=p_thread)<>'group' THEN RAISE EXCEPTION 'Only groups can add people'; END IF;
  SELECT add_members_locked INTO locked FROM public.people_threads WHERE id=p_thread;
  IF locked AND NOT public.is_people_group_manager(p_thread) THEN RAISE EXCEPTION 'Only owners and admins can add members'; END IF;
  SELECT id INTO uid FROM public.profiles WHERE username=lower(trim(leading '@' from trim(p_username)));
  IF uid IS NULL THEN RAISE EXCEPTION 'No user with that username'; END IF;
  IF NOT public.can_add_to_group(auth.uid(),uid) THEN RAISE EXCEPTION 'This person does not allow being added to groups'; END IF;
  INSERT INTO public.people_thread_members(thread_id,user_id) VALUES(p_thread,uid) ON CONFLICT DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_people_bot(p_thread uuid, p_bot uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE locked boolean;
BEGIN
  IF NOT public.is_people_member(p_thread) THEN RAISE EXCEPTION 'Not a member'; END IF;
  IF (SELECT kind FROM public.people_threads WHERE id=p_thread)<>'group' THEN RAISE EXCEPTION 'Only groups can add bots'; END IF;
  SELECT add_members_locked INTO locked FROM public.people_threads WHERE id=p_thread;
  IF locked AND NOT public.is_people_group_manager(p_thread) THEN RAISE EXCEPTION 'Only owners and admins can add bots'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.bots WHERE id=p_bot AND owner_id=auth.uid()) THEN RAISE EXCEPTION 'You can only add your own bots'; END IF;
  INSERT INTO public.people_thread_bots(thread_id,bot_id,added_by) VALUES(p_thread,p_bot,auth.uid()) ON CONFLICT DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.people_thread_info(p_thread uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN NOT public.is_people_member(p_thread) THEN NULL ELSE jsonb_build_object(
    'members',coalesce((SELECT jsonb_agg(jsonb_build_object(
      'id',p.id,'username',p.username,'displayName',p.display_name,'avatarUrl',p.avatar_url,'role',m.role
    )) FROM public.people_thread_members m JOIN public.profiles p ON p.id=m.user_id WHERE m.thread_id=p_thread),'[]'::jsonb),
    'bots',coalesce((SELECT jsonb_agg(jsonb_build_object(
      'id',b.id,'name',b.name,'look',b.look,'addedBy',tb.added_by
    )) FROM public.people_thread_bots tb JOIN public.bots b ON b.id=tb.bot_id WHERE tb.thread_id=p_thread),'[]'::jsonb),
    'requests',CASE WHEN public.is_people_group_manager(p_thread) THEN coalesce((SELECT jsonb_agg(jsonb_build_object(
      'id',p.id,'username',p.username,'displayName',p.display_name,'avatarUrl',p.avatar_url
    )) FROM public.people_group_join_requests r JOIN public.profiles p ON p.id=r.user_id
      WHERE r.thread_id=p_thread AND r.status='pending'),'[]'::jsonb) ELSE '[]'::jsonb END
  ) END;
$$;
