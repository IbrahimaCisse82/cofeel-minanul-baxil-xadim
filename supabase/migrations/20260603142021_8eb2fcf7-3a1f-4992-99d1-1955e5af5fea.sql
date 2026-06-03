
-- ============================================================
-- Sprint S1 — Hardening des privilèges (REVOKE)
-- ============================================================

-- 1) Tables internes : retirer l'accès anon (Data API / GraphQL)
REVOKE ALL ON public.audit_logs FROM anon;
REVOKE ALL ON public.otp_codes FROM anon, authenticated;
REVOKE ALL ON public.push_subscriptions FROM anon;
REVOKE ALL ON public.profiles FROM anon;
REVOKE ALL ON public.user_roles FROM anon;
REVOKE ALL ON public.contributions FROM anon;
REVOKE ALL ON public.events FROM anon;
REVOKE ALL ON public.event_objectives FROM anon;
REVOKE ALL ON public.personal_objectives FROM anon;
REVOKE ALL ON public.notifications FROM anon;
REVOKE ALL ON public.groups FROM anon;
REVOKE ALL ON public.daily_validations FROM anon;
REVOKE ALL ON public.exchange_rate_settings FROM anon;
-- invitations : on garde SELECT anon (page d'invitation publique par token)

-- 2) Fonctions trigger SECURITY DEFINER : retirer EXECUTE direct
REVOKE EXECUTE ON FUNCTION public.audit_contribution_changes() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.audit_event_changes() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.audit_profile_changes() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.audit_user_role_changes() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_on_rejection() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notify_deactivated_collector() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sync_event_total_collected() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sync_objective_collected() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, PUBLIC;

-- has_role / is_admin : utilisées dans les policies, on garde EXECUTE pour authenticated
-- (pas besoin d'action — défaut OK)

-- ============================================================
-- 3) RPC métier : validate_contribution (centralise la logique 3 étapes)
-- ============================================================
CREATE OR REPLACE FUNCTION public.validate_contribution(
  _contribution_id uuid,
  _action text  -- 'validate_collector' | 'validate_supervisor' | 'reject'
, _reason text DEFAULT NULL
)
RETURNS public.contributions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c   public.contributions;
  ev  public.events;
  me  uuid := auth.uid();
  my_profile_id uuid;
  is_collector boolean := false;
  is_supervisor boolean := false;
  am_admin boolean := false;
  new_count int;
  new_status contribution_status;
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO c FROM public.contributions WHERE id = _contribution_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Contribution not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO ev FROM public.events WHERE id = c.event_id;

  SELECT id INTO my_profile_id FROM public.profiles WHERE user_id = me;
  am_admin := public.is_admin(me);
  is_collector := am_admin OR ev.collector_id = my_profile_id;
  is_supervisor := am_admin OR ev.supervisor_id = my_profile_id;

  IF _action = 'validate_collector' THEN
    IF NOT is_collector THEN RAISE EXCEPTION 'Not a collector for this event' USING ERRCODE = '42501'; END IF;
    UPDATE public.contributions
       SET collector_ok = true, status = 'pending_supervisor'
     WHERE id = _contribution_id
     RETURNING * INTO c;

  ELSIF _action = 'validate_supervisor' THEN
    IF NOT is_supervisor THEN RAISE EXCEPTION 'Not a supervisor for this event' USING ERRCODE = '42501'; END IF;
    IF NOT c.collector_ok THEN RAISE EXCEPTION 'Collector validation required first' USING ERRCODE = '22023'; END IF;
    UPDATE public.contributions
       SET supervisor_ok = true, status = 'validated'
     WHERE id = _contribution_id
     RETURNING * INTO c;

  ELSIF _action = 'reject' THEN
    IF NOT (is_collector OR is_supervisor) THEN RAISE EXCEPTION 'Not authorized to reject' USING ERRCODE = '42501'; END IF;
    new_count := COALESCE(c.rejection_count, 0) + 1;
    new_status := CASE WHEN new_count >= 3 THEN 'permanently_rejected'::contribution_status
                       ELSE 'rejected'::contribution_status END;
    UPDATE public.contributions
       SET status = new_status,
           rejection_reason = _reason,
           rejection_count  = new_count,
           collector_ok = false,
           supervisor_ok = false
     WHERE id = _contribution_id
     RETURNING * INTO c;
  ELSE
    RAISE EXCEPTION 'Unknown action: %', _action USING ERRCODE = '22023';
  END IF;

  RETURN c;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.validate_contribution(uuid, text, text) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.validate_contribution(uuid, text, text) TO authenticated;
