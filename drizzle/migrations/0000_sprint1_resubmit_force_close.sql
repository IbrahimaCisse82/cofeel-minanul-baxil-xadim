CREATE OR REPLACE FUNCTION public.resubmit_contribution(_contribution_id uuid, _amount numeric DEFAULT NULL, _notes text DEFAULT NULL)
RETURNS public.contributions LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.contributions;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501'; END IF;
  SELECT * INTO c FROM public.contributions WHERE id = _contribution_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contribution not found' USING ERRCODE = 'P0002'; END IF;
  IF c.user_id <> auth.uid() THEN RAISE EXCEPTION 'Not the owner' USING ERRCODE = '42501'; END IF;
  IF c.status <> 'rejected' THEN RAISE EXCEPTION 'Only rejected contributions can be resubmitted' USING ERRCODE = '22023'; END IF;
  IF COALESCE(c.rejection_count,0) >= 3 THEN RAISE EXCEPTION 'Max attempts reached' USING ERRCODE = '22023'; END IF;
  IF _amount IS NOT NULL AND _amount <= 0 THEN RAISE EXCEPTION 'Invalid amount' USING ERRCODE = '22023'; END IF;
  UPDATE public.contributions
     SET amount = COALESCE(_amount, amount), notes = COALESCE(_notes, notes),
         status = 'pending_collector', collector_ok = false, supervisor_ok = false
   WHERE id = _contribution_id RETURNING * INTO c;
  RETURN c;
END; $$;
REVOKE EXECUTE ON FUNCTION public.resubmit_contribution(uuid, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resubmit_contribution(uuid, numeric, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.force_close_event(_event_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'Admin only' USING ERRCODE = '42501'; END IF;
  PERFORM 1 FROM public.events WHERE id = _event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event not found' USING ERRCODE = 'P0002'; END IF;
  UPDATE public.contributions SET status = 'expired'
   WHERE event_id = _event_id AND NOT supervisor_ok
     AND status NOT IN ('rejected','permanently_rejected','expired');
  GET DIAGNOSTICS n = ROW_COUNT;
  UPDATE public.events SET status = 'closed' WHERE id = _event_id;
  RETURN n;
END; $$;
REVOKE EXECUTE ON FUNCTION public.force_close_event(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.force_close_event(uuid) TO authenticated;