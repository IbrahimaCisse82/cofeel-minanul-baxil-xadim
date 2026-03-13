
-- Allow admins to update any profile (for deactivating members)
CREATE POLICY "Admins update any profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (is_admin(auth.uid()));
