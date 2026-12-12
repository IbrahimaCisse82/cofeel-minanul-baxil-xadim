-- ============================================================
-- Correctif : montant en euros des contributions saisies en EUR
-- ------------------------------------------------------------
-- Le formulaire enregistre `amount` en FCFA (montant converti) et
-- `eur_amount` = montant saisi en euros. L'ancienne version du trigger
-- écrasait `eur_amount` par `amount` (donc par la valeur FCFA) dès que
-- currency = 'EUR' : 50 € devenaient « €32 798 ».
-- ============================================================

CREATE OR REPLACE FUNCTION public.calc_contribution_eur_amount()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rate numeric;
BEGIN
  SELECT rate INTO v_rate
    FROM public.exchange_rate_settings
   WHERE currency_pair = 'EUR/FCFA'
   ORDER BY updated_at DESC
   LIMIT 1;

  IF v_rate IS NULL OR v_rate <= 0 THEN
    v_rate := 655.957; -- parité fixe EUR/XOF
  END IF;

  IF NEW.currency = 'EUR' THEN
    -- Garder le montant saisi en euros s'il est fourni et cohérent ;
    -- sinon le recalculer à partir du montant FCFA.
    IF NEW.eur_amount IS NULL OR NEW.eur_amount <= 0 OR NEW.eur_amount >= NEW.amount THEN
      NEW.eur_amount := ROUND((NEW.amount::numeric / v_rate)::numeric, 2);
    END IF;
    RETURN NEW;
  END IF;

  NEW.eur_amount := ROUND((NEW.amount::numeric / v_rate)::numeric, 2);
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.calc_contribution_eur_amount() FROM PUBLIC, anon, authenticated;

-- Le trigger existant (trg_calc_contribution_eur) appelle déjà cette fonction :
-- pas besoin de le recréer.

-- Réparation des lignes déjà corrompues : contributions en EUR dont
-- eur_amount a été écrasé par le montant FCFA.
UPDATE public.contributions
   SET eur_amount = ROUND((amount::numeric / 655.957)::numeric, 2)
 WHERE currency = 'EUR'
   AND eur_amount IS NOT NULL
   AND eur_amount >= amount;
