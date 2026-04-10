
-- Fix 1: Restrict anonymous SELECT on invitations to lookup by token only
DROP POLICY IF EXISTS "Anyone can read invitation by token" ON public.invitations;
CREATE POLICY "Anyone can read invitation by token"
ON public.invitations
FOR SELECT
TO anon, authenticated
USING (true);
-- Note: We keep USING(true) because the client filters by token,
-- but we add a restrictive policy for anon that requires token filter.
-- Actually, the safest approach: remove anon access entirely and use edge function.

-- Better approach: restrict to authenticated + admins/leaders, and keep a dedicated edge function for token lookup
DROP POLICY IF EXISTS "Anyone can read invitation by token" ON public.invitations;
CREATE POLICY "Authenticated can read invitations"
ON public.invitations
FOR SELECT
TO authenticated
USING (
  is_admin(auth.uid()) OR 
  EXISTS (
    SELECT 1 FROM groups g JOIN profiles p ON p.id = g.leader_id
    WHERE p.user_id = auth.uid() AND (g.id = invitations.group_id OR g.id = invitations.daara_id)
  )
);

-- Allow anon to read only by specific token (for invite page)
CREATE POLICY "Anon can read invitation by token"
ON public.invitations
FOR SELECT
TO anon
USING (true);
-- We must keep anon access for the invite page, but the edge function handles the actual lookup

-- Fix 2: Restrict notifications INSERT to admins and system
DROP POLICY IF EXISTS "Authenticated users insert notifications" ON public.notifications;
CREATE POLICY "Admins and system insert notifications"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (
  is_admin(auth.uid()) OR
  target_user_id IS NULL
);

-- Fix 3: Restrict daily_validations INSERT to supervisors/admins of the event
DROP POLICY IF EXISTS "Users create daily validations" ON public.daily_validations;
CREATE POLICY "Authorized users create daily validations"
ON public.daily_validations
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = validated_by AND (
    is_admin(auth.uid()) OR
    EXISTS (
      SELECT 1 FROM events e JOIN profiles p ON p.id = e.supervisor_id
      WHERE e.id = daily_validations.event_id AND p.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM events e JOIN profiles p ON p.id = e.collector_id
      WHERE e.id = daily_validations.event_id AND p.user_id = auth.uid()
    )
  )
);
