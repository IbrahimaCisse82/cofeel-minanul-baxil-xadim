
CREATE OR REPLACE FUNCTION public.calc_contribution_eur_amount()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rate numeric;
BEGIN
  -- Skip if explicit eur_amount supplied and currency is EUR
  IF NEW.currency = 'EUR' THEN
    NEW.eur_amount := NEW.amount;
    RETURN NEW;
  END IF;

  SELECT rate INTO v_rate
    FROM public.exchange_rate_settings
   WHERE currency_pair = 'EUR/' || NEW.currency
   ORDER BY updated_at DESC
   LIMIT 1;

  IF v_rate IS NULL OR v_rate <= 0 THEN
    -- Fallback: FCFA default
    v_rate := 655.957;
  END IF;

  NEW.eur_amount := ROUND((NEW.amount::numeric / v_rate)::numeric, 2);
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.calc_contribution_eur_amount() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_calc_contribution_eur ON public.contributions;
CREATE TRIGGER trg_calc_contribution_eur
BEFORE INSERT OR UPDATE OF amount, currency ON public.contributions
FOR EACH ROW EXECUTE FUNCTION public.calc_contribution_eur_amount();

-- Backfill existing rows (one-shot)
UPDATE public.contributions
   SET eur_amount = CASE
     WHEN currency = 'EUR' THEN amount
     ELSE ROUND((amount::numeric / 655.957)::numeric, 2)
   END
 WHERE eur_amount IS NULL;

-- Index utile pour les rapports filtrés par event/date/status
CREATE INDEX IF NOT EXISTS idx_contributions_event_status
  ON public.contributions(event_id, status);
CREATE INDEX IF NOT EXISTS idx_contributions_date
  ON public.contributions(date DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user
  ON public.audit_logs(user_id, created_at DESC);
