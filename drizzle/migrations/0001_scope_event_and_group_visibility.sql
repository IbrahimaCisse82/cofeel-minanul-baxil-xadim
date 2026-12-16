DROP POLICY "Events viewable by authenticated" ON public.events;
CREATE POLICY "Events viewable by authenticated"
ON public.events
FOR SELECT
TO authenticated
USING (
  status = 'active'::public.event_status
  OR (select public.is_admin((select auth.uid())))
  OR manager_id = (select public.my_profile_id((select auth.uid())))
  OR collector_id = (select public.my_profile_id((select auth.uid())))
  OR supervisor_id = (select public.my_profile_id((select auth.uid())))
  OR EXISTS (
    SELECT 1
    FROM public.contributions c
    WHERE c.event_id = events.id
      AND c.user_id = (select auth.uid())
  )
);

DROP POLICY "Objectives viewable by authenticated" ON public.event_objectives;
CREATE POLICY "Objectives viewable by authenticated"
ON public.event_objectives
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.events e
    WHERE e.id = event_objectives.event_id
  )
);

DROP POLICY "Groups viewable by authenticated" ON public.groups;
CREATE POLICY "Groups viewable by authenticated"
ON public.groups
FOR SELECT
TO authenticated
USING (
  (select public.is_staff((select auth.uid())))
  OR leader_id = (select public.my_profile_id((select auth.uid())))
  OR id = (
    SELECT p.group_id
    FROM public.profiles p
    WHERE p.user_id = (select auth.uid())
  )
  OR id = (
    SELECT p.daara_id
    FROM public.profiles p
    WHERE p.user_id = (select auth.uid())
  )
);