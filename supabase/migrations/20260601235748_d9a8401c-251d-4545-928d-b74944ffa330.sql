-- =============================================================
-- AUDIT TRIGGERS — automatic logging at the DB level
-- =============================================================
-- Anti-duplicate window: skip insert if an identical log
-- (same user, action, entity) was created in the last 10s.
-- This prevents duplicates with the frontend useAuditLog hook.

-- ---------- Contributions ----------
CREATE OR REPLACE FUNCTION public.audit_contribution_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user   uuid;
  v_action text;
  v_meta   jsonb;
BEGIN
  v_user := COALESCE(auth.uid(), NEW.user_id);
  IF v_user IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.rejection_count > 0 THEN
      v_action := 'contribution.resubmit';
    ELSE
      v_action := 'contribution.create';
    END IF;
    v_meta := jsonb_build_object(
      'amount', NEW.amount,
      'currency', NEW.currency,
      'event_id', NEW.event_id
    );
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status = 'rejected' AND OLD.status IS DISTINCT FROM 'rejected' THEN
      v_action := 'contribution.reject';
      v_meta := jsonb_build_object(
        'reason', NEW.rejection_reason,
        'rejection_count', NEW.rejection_count
      );
    ELSIF NEW.supervisor_ok = true AND OLD.supervisor_ok = false THEN
      v_action := 'contribution.validate_supervisor';
      v_meta := jsonb_build_object('amount', NEW.amount);
    ELSIF NEW.collector_ok = true AND OLD.collector_ok = false THEN
      v_action := 'contribution.validate_collector';
      v_meta := jsonb_build_object('amount', NEW.amount);
    ELSE
      RETURN NEW;
    END IF;
  ELSE
    RETURN NEW;
  END IF;

  -- Anti-duplicate guard (10s window)
  IF EXISTS (
    SELECT 1 FROM public.audit_logs
    WHERE entity_id = NEW.id
      AND action = v_action
      AND user_id = v_user
      AND created_at > now() - interval '10 seconds'
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, metadata)
  VALUES ('contribution', NEW.id, v_user, v_action, v_meta);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_contribution_ins ON public.contributions;
CREATE TRIGGER trg_audit_contribution_ins
  AFTER INSERT ON public.contributions
  FOR EACH ROW EXECUTE FUNCTION public.audit_contribution_changes();

DROP TRIGGER IF EXISTS trg_audit_contribution_upd ON public.contributions;
CREATE TRIGGER trg_audit_contribution_upd
  AFTER UPDATE ON public.contributions
  FOR EACH ROW EXECUTE FUNCTION public.audit_contribution_changes();

-- ---------- Events ----------
CREATE OR REPLACE FUNCTION public.audit_event_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user   uuid;
  v_action text;
  v_meta   jsonb;
BEGIN
  v_user := COALESCE(auth.uid(), NEW.created_by);
  IF v_user IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    v_action := 'event.create';
    v_meta := jsonb_build_object('title', NEW.title);
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'closed' AND OLD.status IS DISTINCT FROM 'closed' THEN
    v_action := 'event.close';
    v_meta := jsonb_build_object('title', NEW.title, 'total_collected', NEW.total_collected);
  ELSE
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.audit_logs
    WHERE entity_id = NEW.id
      AND action = v_action
      AND user_id = v_user
      AND created_at > now() - interval '10 seconds'
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, metadata)
  VALUES ('event', NEW.id, v_user, v_action, v_meta);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_event_ins ON public.events;
CREATE TRIGGER trg_audit_event_ins
  AFTER INSERT ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.audit_event_changes();

DROP TRIGGER IF EXISTS trg_audit_event_upd ON public.events;
CREATE TRIGGER trg_audit_event_upd
  AFTER UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.audit_event_changes();

-- ---------- Profiles (active toggle) ----------
CREATE OR REPLACE FUNCTION public.audit_profile_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user   uuid;
  v_action text;
BEGIN
  v_user := COALESCE(auth.uid(), NEW.user_id);
  IF v_user IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.active IS DISTINCT FROM OLD.active THEN
    v_action := CASE WHEN NEW.active THEN 'member.activate' ELSE 'member.deactivate' END;

    IF EXISTS (
      SELECT 1 FROM public.audit_logs
      WHERE entity_id = NEW.id
        AND action = v_action
        AND user_id = v_user
        AND created_at > now() - interval '10 seconds'
    ) THEN
      RETURN NEW;
    END IF;

    INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, metadata)
    VALUES ('member', NEW.id, v_user, v_action,
            jsonb_build_object('member_name', NEW.name));
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_profile_upd ON public.profiles;
CREATE TRIGGER trg_audit_profile_upd
  AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_profile_changes();

-- ---------- User roles ----------
CREATE OR REPLACE FUNCTION public.audit_user_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid;
  v_meta jsonb;
BEGIN
  v_user := auth.uid();
  IF v_user IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'INSERT' THEN
    v_meta := jsonb_build_object('new_role', NEW.role, 'target_user_id', NEW.user_id);
  ELSIF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
    v_meta := jsonb_build_object('old_role', OLD.role, 'new_role', NEW.role, 'target_user_id', NEW.user_id);
  ELSE
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.audit_logs
    WHERE entity_id = NEW.user_id
      AND action = 'member.role_change'
      AND user_id = v_user
      AND created_at > now() - interval '10 seconds'
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, metadata)
  VALUES ('user_role', NEW.user_id, v_user, 'member.role_change', v_meta);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_user_role_ins ON public.user_roles;
CREATE TRIGGER trg_audit_user_role_ins
  AFTER INSERT ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.audit_user_role_changes();

DROP TRIGGER IF EXISTS trg_audit_user_role_upd ON public.user_roles;
CREATE TRIGGER trg_audit_user_role_upd
  AFTER UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.audit_user_role_changes();