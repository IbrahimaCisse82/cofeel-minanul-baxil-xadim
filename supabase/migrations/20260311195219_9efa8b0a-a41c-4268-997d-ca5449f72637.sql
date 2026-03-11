
-- Fix overly permissive RLS policies

-- Drop the permissive contributions update policy
DROP POLICY "Contributions updatable by authenticated" ON public.contributions;

-- Replace with more specific policies:
-- Collectors can validate (collector_ok) contributions for events they collect
CREATE POLICY "Collectors can update contributions" ON public.contributions
  FOR UPDATE TO authenticated
  USING (
    public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.events e
      JOIN public.profiles p ON p.id = e.collector_id
      WHERE e.id = contributions.event_id AND p.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.events e
      JOIN public.profiles p ON p.id = e.supervisor_id
      WHERE e.id = contributions.event_id AND p.user_id = auth.uid()
    )
  );

-- Drop the permissive notifications insert policy
DROP POLICY "Authenticated insert notifications" ON public.notifications;

-- Replace: users can only insert notifications where they are authenticated
CREATE POLICY "Authenticated users insert notifications" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);
