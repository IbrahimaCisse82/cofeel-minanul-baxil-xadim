
-- Performance indexes for common queries
CREATE INDEX IF NOT EXISTS idx_contributions_event_id ON public.contributions(event_id);
CREATE INDEX IF NOT EXISTS idx_contributions_user_id ON public.contributions(user_id);
CREATE INDEX IF NOT EXISTS idx_contributions_date ON public.contributions(date);
CREATE INDEX IF NOT EXISTS idx_contributions_status ON public.contributions(status);
CREATE INDEX IF NOT EXISTS idx_contributions_event_date ON public.contributions(event_id, date);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_target ON public.notifications(target_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_codes_phone ON public.otp_codes(phone, used);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.invitations(token);
CREATE INDEX IF NOT EXISTS idx_event_objectives_event ON public.event_objectives(event_id);
CREATE INDEX IF NOT EXISTS idx_personal_objectives_user_event ON public.personal_objectives(user_id, event_id);
CREATE INDEX IF NOT EXISTS idx_daily_validations_event_date ON public.daily_validations(event_id, date);

-- Trigger to auto-sync events.total_collected when contributions change
CREATE OR REPLACE FUNCTION public.sync_event_total_collected()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_event_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_event_id := OLD.event_id;
  ELSE
    target_event_id := NEW.event_id;
  END IF;

  UPDATE public.events
  SET total_collected = COALESCE((
    SELECT SUM(amount) FROM public.contributions
    WHERE event_id = target_event_id AND supervisor_ok = true
  ), 0)
  WHERE id = target_event_id;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_total_collected ON public.contributions;
CREATE TRIGGER trg_sync_total_collected
AFTER INSERT OR UPDATE OR DELETE ON public.contributions
FOR EACH ROW
EXECUTE FUNCTION public.sync_event_total_collected();

-- Trigger to auto-sync event_objectives.collected
CREATE OR REPLACE FUNCTION public.sync_objective_collected()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_obj_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_obj_id := OLD.objective_id;
  ELSE
    target_obj_id := NEW.objective_id;
  END IF;

  IF target_obj_id IS NOT NULL THEN
    UPDATE public.event_objectives
    SET collected = COALESCE((
      SELECT SUM(amount) FROM public.contributions
      WHERE objective_id = target_obj_id AND supervisor_ok = true
    ), 0)
    WHERE id = target_obj_id;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_objective_collected ON public.contributions;
CREATE TRIGGER trg_sync_objective_collected
AFTER INSERT OR UPDATE OR DELETE ON public.contributions
FOR EACH ROW
EXECUTE FUNCTION public.sync_objective_collected();
