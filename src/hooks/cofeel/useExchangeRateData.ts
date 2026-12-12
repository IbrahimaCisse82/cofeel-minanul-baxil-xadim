import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/** Parité fixe EUR/XOF, utilisée si la table est vide ou inaccessible. */
export const DEFAULT_EUR_FCFA_RATE = 655.957;
export const EUR_FCFA_PAIR = "EUR/FCFA";

export interface ExchangeRate {
  rate: number;
  updated_at: string | null;
  updated_by: string | null;
}

/** Taux EUR/FCFA courant, partagé par le formulaire de contribution et les paramètres. */
export function useExchangeRate() {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["exchange_rate", isDemo],
    queryFn: async (): Promise<ExchangeRate> => {
      const fallback: ExchangeRate = { rate: DEFAULT_EUR_FCFA_RATE, updated_at: null, updated_by: null };
      if (isDemo) return fallback;
      const { data, error } = await supabase
        .from("exchange_rate_settings")
        .select("rate, updated_at, updated_by")
        .eq("currency_pair", EUR_FCFA_PAIR)
        .maybeSingle();
      if (error || !data || !(Number(data.rate) > 0)) return fallback;
      return { rate: Number(data.rate), updated_at: data.updated_at, updated_by: data.updated_by };
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateExchangeRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ rate, userId }: { rate: number; userId: string }) => {
      if (!(rate > 0) || !Number.isFinite(rate)) throw new Error("Taux invalide");
      // upsert : crée la ligne si elle n'existe pas encore (RLS : admins uniquement)
      const { data, error } = await supabase
        .from("exchange_rate_settings")
        .upsert(
          { currency_pair: EUR_FCFA_PAIR, rate, updated_by: userId, updated_at: new Date().toISOString() },
          { onConflict: "currency_pair" },
        )
        .select("rate")
        .single();
      if (error) throw error;
      return Number(data.rate);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["exchange_rate"] }),
  });
}

/** Conversion EUR → FCFA arrondie au franc. */
export const eurToFcfa = (eur: number, rate: number): number =>
  eur > 0 && rate > 0 ? Math.round(eur * rate) : 0;
