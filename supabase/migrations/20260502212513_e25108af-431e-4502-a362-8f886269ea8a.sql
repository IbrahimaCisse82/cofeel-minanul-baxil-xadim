
-- ═══════════════════════════════════════════════════════
-- 1. ATTACH TRIGGERS (missing from previous migrations)
-- ═══════════════════════════════════════════════════════

CREATE OR REPLACE TRIGGER trg_sync_event_total
  AFTER INSERT OR UPDATE OR DELETE ON public.contributions
  FOR EACH ROW EXECUTE FUNCTION public.sync_event_total_collected();

CREATE OR REPLACE TRIGGER trg_sync_objective_total
  AFTER INSERT OR UPDATE OR DELETE ON public.contributions
  FOR EACH ROW EXECUTE FUNCTION public.sync_objective_collected();

-- ═══════════════════════════════════════════════════════
-- 2. FOREIGN KEYS for referential integrity
-- ═══════════════════════════════════════════════════════

-- contributions → events
ALTER TABLE public.contributions
  ADD CONSTRAINT fk_contributions_event
  FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

-- contributions → event_objectives (nullable)
ALTER TABLE public.contributions
  ADD CONSTRAINT fk_contributions_objective
  FOREIGN KEY (objective_id) REFERENCES public.event_objectives(id) ON DELETE SET NULL;

-- contributions → personal_objectives (nullable)
ALTER TABLE public.contributions
  ADD CONSTRAINT fk_contributions_personal_obj
  FOREIGN KEY (personal_obj_id) REFERENCES public.personal_objectives(id) ON DELETE SET NULL;

-- event_objectives → events
ALTER TABLE public.event_objectives
  ADD CONSTRAINT fk_event_objectives_event
  FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

-- daily_validations → events
ALTER TABLE public.daily_validations
  ADD CONSTRAINT fk_daily_validations_event
  FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

-- personal_objectives → events
ALTER TABLE public.personal_objectives
  ADD CONSTRAINT fk_personal_objectives_event
  FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;

-- invitations → groups (nullable)
ALTER TABLE public.invitations
  ADD CONSTRAINT fk_invitations_group
  FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE SET NULL;

-- invitations → groups for daara (nullable)
ALTER TABLE public.invitations
  ADD CONSTRAINT fk_invitations_daara
  FOREIGN KEY (daara_id) REFERENCES public.groups(id) ON DELETE SET NULL;

-- ═══════════════════════════════════════════════════════
-- 3. STORAGE BUCKET for contribution screenshots
-- ═══════════════════════════════════════════════════════

INSERT INTO storage.buckets (id, name, public)
VALUES ('contribution-proofs', 'contribution-proofs', false)
ON CONFLICT (id) DO NOTHING;

-- Authenticated users can upload proofs
CREATE POLICY "Users upload contribution proofs"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'contribution-proofs');

-- Authenticated users can view proofs
CREATE POLICY "Authenticated view contribution proofs"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'contribution-proofs');

-- Only admins can delete proofs
CREATE POLICY "Admins delete contribution proofs"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'contribution-proofs' AND public.is_admin(auth.uid()));
