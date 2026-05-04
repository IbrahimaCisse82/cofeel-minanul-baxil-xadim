
-- 1. Add new enum values
ALTER TYPE public.contribution_status ADD VALUE IF NOT EXISTS 'expired';
ALTER TYPE public.contribution_status ADD VALUE IF NOT EXISTS 'permanently_rejected';

-- 2. Add new columns to contributions
ALTER TABLE public.contributions 
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS rejection_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'FCFA',
  ADD COLUMN IF NOT EXISTS eur_amount numeric;

-- 3. Create audit_logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view audit logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "Authenticated users create audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);

-- 4. Create exchange_rate_settings table
CREATE TABLE IF NOT EXISTS public.exchange_rate_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  currency_pair text NOT NULL DEFAULT 'EUR/FCFA' UNIQUE,
  rate numeric NOT NULL DEFAULT 655.957,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.exchange_rate_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view rates"
  ON public.exchange_rate_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can update rates"
  ON public.exchange_rate_settings FOR UPDATE
  TO authenticated
  USING (is_admin(auth.uid()));

CREATE POLICY "Only admins can insert rates"
  ON public.exchange_rate_settings FOR INSERT
  TO authenticated
  WITH CHECK (is_admin(auth.uid()));

INSERT INTO public.exchange_rate_settings (currency_pair, rate) VALUES ('EUR/FCFA', 655.957)
ON CONFLICT (currency_pair) DO NOTHING;

-- 5. Trigger: notify member on contribution rejection
CREATE OR REPLACE FUNCTION public.notify_on_rejection()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'rejected' AND (OLD.status IS DISTINCT FROM 'rejected') THEN
    INSERT INTO public.notifications (icon, title, body, target_user_id)
    VALUES (
      '❌',
      'Contribution Rejetée',
      COALESCE('Raison : ' || NEW.rejection_reason, 'Votre contribution a été rejetée.') || ' (Rejet ' || NEW.rejection_count || '/3)',
      NEW.user_id
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_rejection ON public.contributions;
CREATE TRIGGER trg_notify_on_rejection
  AFTER UPDATE ON public.contributions
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_rejection();

-- 6. Trigger: notify admin when collector/supervisor is deactivated
CREATE OR REPLACE FUNCTION public.notify_deactivated_collector()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  ev RECORD;
  admin_user RECORD;
BEGIN
  IF OLD.active = true AND NEW.active = false THEN
    FOR ev IN
      SELECT e.id, e.title, e.created_by
      FROM public.events e
      WHERE e.status = 'active'
        AND (e.collector_id = OLD.id OR e.supervisor_id = OLD.id)
    LOOP
      IF ev.created_by IS NOT NULL THEN
        INSERT INTO public.notifications (icon, title, body, target_user_id)
        VALUES (
          '⚠️',
          'Collecteur/Superviseur Désactivé',
          'Le membre ' || OLD.name || ' a été désactivé. Veuillez assigner un remplaçant pour l''événement "' || ev.title || '".',
          ev.created_by
        );
      END IF;
      FOR admin_user IN
        SELECT ur.user_id FROM public.user_roles ur WHERE ur.role IN ('super_admin', 'admin')
      LOOP
        IF admin_user.user_id IS DISTINCT FROM ev.created_by THEN
          INSERT INTO public.notifications (icon, title, body, target_user_id)
          VALUES (
            '⚠️',
            'Collecteur/Superviseur Désactivé',
            'Le membre ' || OLD.name || ' a été désactivé. Veuillez assigner un remplaçant pour l''événement "' || ev.title || '".',
            admin_user.user_id
          );
        END IF;
      END LOOP;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_deactivated_collector ON public.profiles;
CREATE TRIGGER trg_notify_deactivated_collector
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_deactivated_collector();

-- 7. Enable realtime for audit_logs
ALTER PUBLICATION supabase_realtime ADD TABLE public.audit_logs;
