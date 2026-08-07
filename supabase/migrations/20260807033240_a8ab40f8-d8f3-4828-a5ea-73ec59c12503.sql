
CREATE OR REPLACE FUNCTION public.notify_contribution_workflow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ev            public.events;
  contributor   text;
  target        uuid;
  admin_row     RECORD;
BEGIN
  SELECT * INTO ev FROM public.events WHERE id = NEW.event_id;
  SELECT name INTO contributor FROM public.profiles WHERE user_id = NEW.user_id;

  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.status = 'pending_collector' AND OLD.status IS DISTINCT FROM 'pending_collector') THEN
    SELECT user_id INTO target FROM public.profiles WHERE id = ev.collector_id;
    IF target IS NOT NULL THEN
      INSERT INTO public.notifications (icon, title, body, target_user_id)
      VALUES ('💰', 'Contribution à valider',
              COALESCE(contributor, 'Un membre') || ' a déclaré ' || NEW.amount || ' ' || NEW.currency || ' — ' || ev.title, target);
    ELSE
      FOR admin_row IN SELECT user_id FROM public.user_roles WHERE role IN ('super_admin','admin') LOOP
        INSERT INTO public.notifications (icon, title, body, target_user_id)
        VALUES ('💰', 'Contribution à valider',
                COALESCE(contributor, 'Un membre') || ' a déclaré ' || NEW.amount || ' ' || NEW.currency || ' — ' || ev.title, admin_row.user_id);
      END LOOP;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.collector_ok = true AND OLD.collector_ok = false THEN
    SELECT user_id INTO target FROM public.profiles WHERE id = ev.supervisor_id;
    IF target IS NOT NULL THEN
      INSERT INTO public.notifications (icon, title, body, target_user_id)
      VALUES ('🕵️', 'Validation superviseur requise',
              'Contribution de ' || COALESCE(contributor, 'un membre') || ' (' || NEW.amount || ' ' || NEW.currency || ') — ' || ev.title, target);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.supervisor_ok = true AND OLD.supervisor_ok = false THEN
    INSERT INTO public.notifications (icon, title, body, target_user_id)
    VALUES ('✅', 'Contribution validée',
            'Votre contribution de ' || NEW.amount || ' ' || NEW.currency || ' pour ' || ev.title || ' est validée.', NEW.user_id);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_contribution_ins ON public.contributions;
CREATE TRIGGER trg_notify_contribution_ins
AFTER INSERT ON public.contributions
FOR EACH ROW EXECUTE FUNCTION public.notify_contribution_workflow();

DROP TRIGGER IF EXISTS trg_notify_contribution_upd ON public.contributions;
CREATE TRIGGER trg_notify_contribution_upd
AFTER UPDATE ON public.contributions
FOR EACH ROW EXECUTE FUNCTION public.notify_contribution_workflow();

CREATE OR REPLACE FUNCTION public.notify_event_closed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  t RECORD;
BEGIN
  IF NEW.status = 'closed' AND OLD.status IS DISTINCT FROM 'closed' THEN
    FOR t IN
      SELECT DISTINCT p.user_id
      FROM public.profiles p
      WHERE p.id IN (NEW.collector_id, NEW.supervisor_id, NEW.manager_id)
        AND p.user_id IS NOT NULL
    LOOP
      INSERT INTO public.notifications (icon, title, body, target_user_id)
      VALUES ('🔒', 'Événement clôturé',
              'L''événement "' || NEW.title || '" est clôturé. Total : ' || NEW.total_collected, t.user_id);
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_event_closed ON public.events;
CREATE TRIGGER trg_notify_event_closed
AFTER UPDATE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.notify_event_closed();
