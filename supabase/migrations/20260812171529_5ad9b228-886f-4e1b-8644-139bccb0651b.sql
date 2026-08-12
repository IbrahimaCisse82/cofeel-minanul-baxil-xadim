
-- Helpers
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role <> 'taloube')
$$;

CREATE OR REPLACE FUNCTION public.my_profile_id(_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.profiles WHERE user_id = _user_id LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.can_see_event(_event_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_admin(_user_id) OR EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = _event_id
      AND public.my_profile_id(_user_id) IN (e.manager_id, e.collector_id, e.supervisor_id)
  )
$$;

-- profiles
DROP POLICY IF EXISTS "Profiles viewable by authenticated" ON public.profiles;
CREATE POLICY "Profiles visible to self, group peers and staff"
ON public.profiles FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_admin(auth.uid())
  OR public.is_staff(auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.profiles me
    WHERE me.user_id = auth.uid()
      AND ((me.group_id IS NOT NULL AND me.group_id = profiles.group_id)
        OR (me.daara_id IS NOT NULL AND me.daara_id = profiles.daara_id))
  )
);

-- user_roles
DROP POLICY IF EXISTS "Roles viewable by authenticated" ON public.user_roles;
CREATE POLICY "Own role or admins"
ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- contributions
DROP POLICY IF EXISTS "Contributions viewable by authenticated" ON public.contributions;
CREATE POLICY "Contributions visible to owner, event staff and admins"
ON public.contributions FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR public.can_see_event(event_id, auth.uid())
);

-- personal_objectives
DROP POLICY IF EXISTS "Personal objectives viewable" ON public.personal_objectives;
CREATE POLICY "Own personal objectives or admins"
ON public.personal_objectives FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- daily_validations
DROP POLICY IF EXISTS "Daily validations viewable" ON public.daily_validations;
CREATE POLICY "Daily validations visible to event staff and admins"
ON public.daily_validations FOR SELECT TO authenticated
USING (public.can_see_event(event_id, auth.uid()));

-- invitations: no anonymous table reads
DROP POLICY IF EXISTS "Anon can read invitation by token" ON public.invitations;
REVOKE SELECT ON public.invitations FROM anon;

CREATE OR REPLACE FUNCTION public.get_invitation_by_token(_token text)
RETURNS TABLE (id uuid, name text, phone text, role app_role, group_id uuid, daara_id uuid, expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.id, i.name, i.phone, i.role, i.group_id, i.daara_id, i.expires_at
  FROM public.invitations i
  WHERE i.token = _token AND i.used = false AND i.expires_at > now()
  LIMIT 1
$$;
GRANT EXECUTE ON FUNCTION public.get_invitation_by_token(text) TO anon, authenticated;

-- storage: contribution proofs scoped to owner folder
DROP POLICY IF EXISTS "Authenticated view contribution proofs" ON storage.objects;
DROP POLICY IF EXISTS "Users upload contribution proofs" ON storage.objects;
CREATE POLICY "Own contribution proofs or admins"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'contribution-proofs'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin(auth.uid()))
);
CREATE POLICY "Upload own contribution proofs"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'contribution-proofs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
