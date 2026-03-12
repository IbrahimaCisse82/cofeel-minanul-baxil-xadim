
-- Create invitations table
CREATE TABLE public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  role app_role NOT NULL DEFAULT 'taloube',
  group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  daara_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  created_by uuid NOT NULL,
  name text,
  phone text,
  used boolean NOT NULL DEFAULT false,
  used_by uuid,
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Admins and group leaders can manage invitations
CREATE POLICY "Admins can manage invitations" ON public.invitations
  FOR ALL TO authenticated
  USING (is_admin(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.groups g
    JOIN public.profiles p ON p.id = g.leader_id
    WHERE p.user_id = auth.uid() AND (g.id = invitations.group_id OR g.id = invitations.daara_id)
  ))
  WITH CHECK (is_admin(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.groups g
    JOIN public.profiles p ON p.id = g.leader_id
    WHERE p.user_id = auth.uid() AND (g.id = invitations.group_id OR g.id = invitations.daara_id)
  ));

-- Anyone can read an invitation by token (for the registration page, using anon)
CREATE POLICY "Anyone can read invitation by token" ON public.invitations
  FOR SELECT TO anon, authenticated
  USING (true);
