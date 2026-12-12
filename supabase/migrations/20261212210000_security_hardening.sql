-- ============================================================================
-- Durcissement sécurité Cofeel — suite à l'audit du 12/12/2026
-- Constats traités : C1 C2 C3 C6 E1 E2 E3 M3 M4 (voir rapport d'audit)
-- Idempotent : peut être rejoué sans erreur.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. Helpers SECURITY DEFINER (contournent la RLS pour éviter les récursions)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.shares_group(_viewer uuid, _group_id uuid, _daara_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles me
    WHERE me.user_id = _viewer
      AND ((me.group_id IS NOT NULL AND me.group_id = _group_id)
        OR (me.daara_id IS NOT NULL AND me.daara_id = _daara_id))
  )
$$;

CREATE OR REPLACE FUNCTION public.is_group_leader(_user_id uuid, _group_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _group_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.groups g JOIN public.profiles p ON p.id = g.leader_id
    WHERE g.id = _group_id AND p.user_id = _user_id
  )
$$;

REVOKE EXECUTE ON FUNCTION public.shares_group(uuid, uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_group_leader(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shares_group(uuid, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_leader(uuid, uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- C2. profiles : la règle de lecture relisait profiles → récursion infinie
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Profiles visible to self, group peers and staff" ON public.profiles;
CREATE POLICY "Profiles visible to self, group peers and staff"
ON public.profiles FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_admin(auth.uid())
  OR public.is_staff(auth.uid())
  OR public.shares_group(auth.uid(), group_id, daara_id)
);

-- E2. Un membre ne modifie que son nom et son avatar (pas active, groupe, téléphone…)
DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles; -- créé par handle_new_user

CREATE OR REPLACE FUNCTION public.guard_profile_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- auth.uid() NULL = clé de service / triggers système : pas de restriction
  IF auth.uid() IS NULL OR public.is_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id  IS DISTINCT FROM OLD.user_id
  OR NEW.active   IS DISTINCT FROM OLD.active
  OR NEW.group_id IS DISTINCT FROM OLD.group_id
  OR NEW.daara_id IS DISTINCT FROM OLD.daara_id
  OR NEW.phone    IS DISTINCT FROM OLD.phone
  OR NEW.email    IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'Seuls le nom et l''avatar sont modifiables' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_profile_update() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_guard_profile_update ON public.profiles;
CREATE TRIGGER trg_guard_profile_update
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_update();

-- ----------------------------------------------------------------------------
-- C1. contributions : plus aucune écriture directe par les membres
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users create own contributions" ON public.contributions;
DROP POLICY IF EXISTS "Owners can fix rejected contributions" ON public.contributions;
-- (la règle "Admins can update contributions" est conservée)

DO $$ BEGIN
  ALTER TABLE public.contributions
    ADD CONSTRAINT contributions_amount_positive CHECK (amount > 0) NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE public.contributions
    ADD CONSTRAINT contributions_currency_known CHECK (currency IN ('FCFA', 'EUR')) NOT VALID;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
-- NOT VALID : les lignes existantes ne sont pas revérifiées (voir requête
-- d'inventaire en fin de fichier), toutes les nouvelles écritures le sont.

CREATE OR REPLACE FUNCTION public.create_contribution(
  _event_id uuid,
  _amount bigint,
  _method public.payment_method,
  _date date DEFAULT CURRENT_DATE,
  _time time DEFAULT CURRENT_TIME,
  _objective_id uuid DEFAULT NULL,
  _personal_obj_id uuid DEFAULT NULL,
  _notes text DEFAULT NULL,
  _screenshot_name text DEFAULT NULL,
  _currency text DEFAULT 'FCFA',
  _eur_amount numeric DEFAULT NULL
)
RETURNS public.contributions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  ev public.events;
  c  public.contributions;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = me AND active) THEN
    RAISE EXCEPTION 'Compte inactif' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO ev FROM public.events WHERE id = _event_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Événement introuvable' USING ERRCODE = 'P0002'; END IF;
  IF ev.status <> 'active' THEN RAISE EXCEPTION 'Événement clôturé' USING ERRCODE = '22023'; END IF;

  IF _amount IS NULL OR _amount <= 0 OR _amount > 100000000 THEN
    RAISE EXCEPTION 'Montant invalide' USING ERRCODE = '22023';
  END IF;
  IF COALESCE(_currency, 'FCFA') NOT IN ('FCFA', 'EUR') THEN
    RAISE EXCEPTION 'Devise invalide' USING ERRCODE = '22023';
  END IF;
  IF _date > CURRENT_DATE + 1 THEN
    RAISE EXCEPTION 'Date dans le futur' USING ERRCODE = '22023';
  END IF;
  IF _objective_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.event_objectives WHERE id = _objective_id AND event_id = _event_id
  ) THEN
    RAISE EXCEPTION 'Objectif hors événement' USING ERRCODE = '22023';
  END IF;
  IF _personal_obj_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.personal_objectives WHERE id = _personal_obj_id AND event_id = _event_id AND user_id = me
  ) THEN
    RAISE EXCEPTION 'Objectif personnel invalide' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.contributions (
    event_id, user_id, amount, method, date, time, objective_id, personal_obj_id,
    notes, screenshot_name, currency, eur_amount
    -- status, collector_ok, supervisor_ok, rejection_* : valeurs par défaut imposées
  ) VALUES (
    _event_id, me, _amount, _method, COALESCE(_date, CURRENT_DATE), COALESCE(_time, CURRENT_TIME),
    _objective_id, _personal_obj_id, left(_notes, 1000), left(_screenshot_name, 300),
    COALESCE(_currency, 'FCFA'), CASE WHEN _currency = 'EUR' THEN _eur_amount END
  )
  RETURNING * INTO c;
  RETURN c;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_contribution(uuid, bigint, public.payment_method, date, time, uuid, uuid, text, text, text, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_contribution(uuid, bigint, public.payment_method, date, time, uuid, uuid, text, text, text, numeric) TO authenticated;

-- validate_contribution : contrôle des statuts + séparation des tâches
CREATE OR REPLACE FUNCTION public.validate_contribution(_contribution_id uuid, _action text, _reason text DEFAULT NULL)
RETURNS public.contributions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  SELECT id INTO my_profile_id FROM public.profiles WHERE user_id = me AND active;
  am_admin := public.is_admin(me);
  is_collector := am_admin OR (my_profile_id IS NOT NULL AND ev.collector_id = my_profile_id);
  is_supervisor := am_admin OR (my_profile_id IS NOT NULL AND ev.supervisor_id = my_profile_id);

  -- Personne (hors admin) ne valide ni ne rejette sa propre contribution
  IF c.user_id = me AND NOT am_admin THEN
    RAISE EXCEPTION 'Impossible de traiter sa propre contribution' USING ERRCODE = '42501';
  END IF;

  IF _action = 'validate_collector' THEN
    IF NOT is_collector THEN RAISE EXCEPTION 'Not a collector for this event' USING ERRCODE = '42501'; END IF;
    IF c.status <> 'pending_collector' THEN RAISE EXCEPTION 'Contribution non en attente du collecteur' USING ERRCODE = '22023'; END IF;
    UPDATE public.contributions
       SET collector_ok = true, status = 'pending_supervisor'
     WHERE id = _contribution_id
     RETURNING * INTO c;

  ELSIF _action = 'validate_supervisor' THEN
    IF NOT is_supervisor THEN RAISE EXCEPTION 'Not a supervisor for this event' USING ERRCODE = '42501'; END IF;
    IF NOT c.collector_ok OR c.status <> 'pending_supervisor' THEN
      RAISE EXCEPTION 'Collector validation required first' USING ERRCODE = '22023';
    END IF;
    UPDATE public.contributions
       SET supervisor_ok = true, status = 'validated'
     WHERE id = _contribution_id
     RETURNING * INTO c;

  ELSIF _action = 'reject' THEN
    IF NOT (is_collector OR is_supervisor) THEN RAISE EXCEPTION 'Not authorized to reject' USING ERRCODE = '42501'; END IF;
    IF c.status NOT IN ('pending_collector', 'pending_supervisor') THEN
      RAISE EXCEPTION 'Seule une contribution en attente peut être rejetée' USING ERRCODE = '22023';
    END IF;
    new_count := COALESCE(c.rejection_count, 0) + 1;
    new_status := CASE WHEN new_count >= 3 THEN 'permanently_rejected'::contribution_status
                       ELSE 'rejected'::contribution_status END;
    UPDATE public.contributions
       SET status = new_status,
           rejection_reason = left(_reason, 500),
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
GRANT EXECUTE ON FUNCTION public.validate_contribution(uuid, text, text) TO authenticated;

-- E3. Fonctions jusqu'ici absentes de supabase/migrations (présentes seulement dans drizzle/)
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
  IF _amount IS NOT NULL AND (_amount <= 0 OR _amount > 100000000) THEN RAISE EXCEPTION 'Invalid amount' USING ERRCODE = '22023'; END IF;
  IF EXISTS (SELECT 1 FROM public.events WHERE id = c.event_id AND status <> 'active') THEN
    RAISE EXCEPTION 'Événement clôturé' USING ERRCODE = '22023';
  END IF;
  UPDATE public.contributions
     SET amount = COALESCE(_amount, amount)::bigint, notes = COALESCE(left(_notes, 1000), notes),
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

-- E3. Triggers en double (chaque total était recalculé deux fois)
DROP TRIGGER IF EXISTS trg_sync_total_collected ON public.contributions;
DROP TRIGGER IF EXISTS trg_sync_objective_total ON public.contributions;

-- ----------------------------------------------------------------------------
-- C3. invitations : un chef de groupe n'attribue que des rôles de base
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can manage invitations" ON public.invitations;
DROP POLICY IF EXISTS "Authenticated can read invitations" ON public.invitations;

DROP POLICY IF EXISTS "Admins manage invitations" ON public.invitations;
CREATE POLICY "Admins manage invitations"
ON public.invitations FOR ALL TO authenticated
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Leaders read their group invitations" ON public.invitations;
CREATE POLICY "Leaders read their group invitations"
ON public.invitations FOR SELECT TO authenticated
USING (public.is_group_leader(auth.uid(), group_id) OR public.is_group_leader(auth.uid(), daara_id));

DROP POLICY IF EXISTS "Leaders create basic invitations" ON public.invitations;
CREATE POLICY "Leaders create basic invitations"
ON public.invitations FOR INSERT TO authenticated
WITH CHECK (
  created_by = auth.uid()
  AND role IN ('taloube', 'dieuwrigne')
  AND (public.is_group_leader(auth.uid(), group_id) OR public.is_group_leader(auth.uid(), daara_id))
  AND used = false
);

-- C4. Suivi des SMS d'invitation (limitation des renvois par send-invitation-sms)
ALTER TABLE public.invitations ADD COLUMN IF NOT EXISTS sms_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.invitations ADD COLUMN IF NOT EXISTS last_sms_at timestamptz;

-- ----------------------------------------------------------------------------
-- E1. notifications : plus de mise à jour directe ; « lu » géré par utilisateur
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;

CREATE TABLE IF NOT EXISTS public.notification_reads (
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, user_id)
);
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.notification_reads FROM anon;
GRANT SELECT ON public.notification_reads TO authenticated;
DROP POLICY IF EXISTS "Own notification reads" ON public.notification_reads;
CREATE POLICY "Own notification reads"
ON public.notification_reads FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.mark_notifications_read(_ids uuid[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501'; END IF;
  -- Notifications personnelles : indicateur sur la ligne
  UPDATE public.notifications SET read = true
   WHERE id = ANY(_ids) AND target_user_id = me AND NOT read;
  -- Annonces générales : lecture propre à chaque utilisateur
  INSERT INTO public.notification_reads (notification_id, user_id)
  SELECT n.id, me FROM public.notifications n
   WHERE n.id = ANY(_ids) AND n.target_user_id IS NULL
  ON CONFLICT DO NOTHING;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.mark_notifications_read(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_notifications_read(uuid[]) TO authenticated;

-- ----------------------------------------------------------------------------
-- M4. Libellé des montants dans les notifications (50 EUR au lieu de 32798 EUR)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fmt_contribution_amount(_amount bigint, _currency text, _eur numeric)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN _currency = 'EUR' AND _eur IS NOT NULL
      THEN trim(to_char(_eur, 'FM999G999G990D00')) || ' EUR (' || trim(to_char(_amount, 'FM999G999G999G990')) || ' F)'
    ELSE trim(to_char(_amount, 'FM999G999G999G990')) || ' F'
  END
$$;

CREATE OR REPLACE FUNCTION public.notify_contribution_workflow()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ev            public.events;
  contributor   text;
  target        uuid;
  admin_row     RECORD;
  amt           text := public.fmt_contribution_amount(NEW.amount, NEW.currency, NEW.eur_amount);
BEGIN
  SELECT * INTO ev FROM public.events WHERE id = NEW.event_id;
  SELECT name INTO contributor FROM public.profiles WHERE user_id = NEW.user_id;
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.status = 'pending_collector' AND OLD.status IS DISTINCT FROM 'pending_collector') THEN
    SELECT user_id INTO target FROM public.profiles WHERE id = ev.collector_id;
    IF target IS NOT NULL THEN
      INSERT INTO public.notifications (icon, title, body, target_user_id)
      VALUES ('💰', 'Contribution à valider',
              COALESCE(contributor, 'Un membre') || ' a déclaré ' || amt || ' — ' || ev.title, target);
    ELSE
      FOR admin_row IN SELECT user_id FROM public.user_roles WHERE role IN ('super_admin','admin') LOOP
        INSERT INTO public.notifications (icon, title, body, target_user_id)
        VALUES ('💰', 'Contribution à valider',
                COALESCE(contributor, 'Un membre') || ' a déclaré ' || amt || ' — ' || ev.title, admin_row.user_id);
      END LOOP;
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.collector_ok = true AND OLD.collector_ok = false THEN
    SELECT user_id INTO target FROM public.profiles WHERE id = ev.supervisor_id;
    IF target IS NOT NULL THEN
      INSERT INTO public.notifications (icon, title, body, target_user_id)
      VALUES ('🕵️', 'Validation superviseur requise',
              'Contribution de ' || COALESCE(contributor, 'un membre') || ' (' || amt || ') — ' || ev.title, target);
    END IF;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.supervisor_ok = true AND OLD.supervisor_ok = false THEN
    INSERT INTO public.notifications (icon, title, body, target_user_id)
    VALUES ('✅', 'Contribution validée',
            'Votre contribution de ' || amt || ' pour ' || ev.title || ' est validée.', NEW.user_id);
  END IF;
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- C6. Push : nom de fonction pg_net corrigé ; un échec ne bloque plus rien
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.dispatch_push_notification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_url text;
  v_secret text;
BEGIN
  SELECT value INTO v_url FROM public.app_config WHERE key = 'push_function_url';
  SELECT value INTO v_secret FROM public.app_config WHERE key = 'push_hook_secret';
  IF v_url IS NULL OR v_secret IS NULL THEN
    RETURN NEW;
  END IF;
  BEGIN
    PERFORM net.http_post(
      url := v_url,
      headers := jsonb_build_object('Content-Type','application/json','x-push-hook-secret', v_secret),
      body := jsonb_build_object(
        'notification_id', NEW.id,
        'target_user_id', NEW.target_user_id,
        'title', NEW.title,
        'body', NEW.body,
        'icon', NEW.icon
      )
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'dispatch_push_notification: %', SQLERRM;
  END;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.dispatch_push_notification() FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- M3. Journal d'audit : écrit uniquement par le serveur
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users create audit logs" ON public.audit_logs;

-- Actions jusqu'ici journalisées seulement par le client
CREATE OR REPLACE FUNCTION public.audit_event_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'active' AND OLD.status = 'closed' THEN
    v_action := 'event.reopen';
    v_meta := jsonb_build_object('title', NEW.title);
  ELSE
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.audit_logs
    WHERE entity_id = NEW.id AND action = v_action AND user_id = v_user
      AND created_at > now() - interval '10 seconds'
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, metadata)
  VALUES ('event', NEW.id, v_user, v_action, v_meta);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.audit_exchange_rate_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.rate IS DISTINCT FROM OLD.rate) THEN
    INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, metadata)
    VALUES ('exchange_rate_settings', NEW.id, auth.uid(), 'settings.exchange_rate',
            jsonb_build_object('pair', NEW.currency_pair, 'rate', NEW.rate,
                               'previous', CASE WHEN TG_OP = 'UPDATE' THEN OLD.rate END));
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_audit_exchange_rate ON public.exchange_rate_settings;
CREATE TRIGGER trg_audit_exchange_rate
AFTER INSERT OR UPDATE ON public.exchange_rate_settings
FOR EACH ROW EXECUTE FUNCTION public.audit_exchange_rate_changes();

CREATE OR REPLACE FUNCTION public.audit_invitation_changes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.audit_logs (entity_type, entity_id, user_id, action, metadata)
  VALUES ('invitation', NEW.id, NEW.created_by, 'invitation.create',
          jsonb_build_object('role', NEW.role, 'group_id', NEW.group_id, 'daara_id', NEW.daara_id));
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_audit_invitation ON public.invitations;
CREATE TRIGGER trg_audit_invitation
AFTER INSERT ON public.invitations
FOR EACH ROW EXECUTE FUNCTION public.audit_invitation_changes();

REVOKE EXECUTE ON FUNCTION public.audit_exchange_rate_changes() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.audit_invitation_changes() FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- Inventaire à lancer après application (lecture seule) : contributions
-- suspectes créées avant ce correctif.
--
-- SELECT c.id, c.created_at, c.amount, c.status, p.name
--   FROM public.contributions c
--   LEFT JOIN public.profiles p ON p.user_id = c.user_id
--  WHERE c.amount <= 0
--     OR (c.supervisor_ok AND NOT EXISTS (
--          SELECT 1 FROM public.audit_logs a
--           WHERE a.entity_id = c.id AND a.action = 'contribution.validate_supervisor'))
--  ORDER BY c.created_at DESC;
-- ============================================================================
