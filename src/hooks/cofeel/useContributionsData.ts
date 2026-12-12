import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_CONTRIBUTIONS } from "@/data/demoData";
import type { Contribution, ContributionStatus, NewContribution } from "@/types/cofeel";

const CHUNK = 1000;

/** Loads every contribution in 1000-row chunks so results are never silently truncated. */
export function useContributions() {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["contributions", isDemo],
    queryFn: async (): Promise<Contribution[]> => {
      if (isDemo) return DEMO_CONTRIBUTIONS as Contribution[];
      const all: Contribution[] = [];
      for (let from = 0; ; from += CHUNK) {
        const { data, error } = await supabase
          .from("contributions")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id", { ascending: true })
          .range(from, from + CHUNK - 1);
        if (error) throw error;
        all.push(...((data ?? []) as Contribution[]));
        if (!data || data.length < CHUNK) break;
      }
      return all;
    },
  });
}

export function useContributionsPaginated(page = 0, pageSize = 50) {
  const { isDemo } = useAuth();
  const from = page * pageSize;
  const to = from + pageSize - 1;
  return useQuery({
    queryKey: ["contributions_paginated", isDemo, page, pageSize],
    queryFn: async () => {
      if (isDemo) return { data: DEMO_CONTRIBUTIONS, count: DEMO_CONTRIBUTIONS.length, page, pageSize };
      const { data, error, count } = await supabase
        .from("contributions")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, to);
      if (error) throw error;
      return { data: data as Contribution[], count: count ?? 0, page, pageSize };
    },
  });
}

export function useCreateContribution() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (contrib: NewContribution) => {
      // RPC serveur : statut et validations imposés, événement actif et montant vérifiés
      const { data, error } = await supabase.rpc("create_contribution", {
        _event_id: contrib.event_id,
        _amount: contrib.amount,
        _method: contrib.method,
        _date: contrib.date,
        _time: contrib.time,
        _objective_id: contrib.objective_id,
        _personal_obj_id: contrib.personal_obj_id,
        _notes: contrib.notes,
        _screenshot_name: contrib.screenshot_name,
        _currency: contrib.currency,
        _eur_amount: contrib.eur_amount,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contributions"] });
      qc.invalidateQueries({ queryKey: ["contributions_paginated"] });
    },
  });
}

export function useUpdateContribution() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; collector_ok?: boolean; supervisor_ok?: boolean; status?: ContributionStatus; rejection_reason?: string | null; rejection_count?: number }) => {
      const { error } = await supabase.from("contributions").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contributions"] });
      qc.invalidateQueries({ queryKey: ["contributions_paginated"] });
    },
  });
}

/**
 * RPC-based 3-step validation. Centralizes business rules server-side
 * (collector/supervisor checks, rejection counter, status transitions).
 */
export function useValidateContribution() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      id: string;
      action: "validate_collector" | "validate_supervisor" | "reject";
      reason?: string;
    }) => {
      const { data, error } = await supabase.rpc("validate_contribution", {
        _contribution_id: args.id,
        _action: args.action,
        // paramètre optionnel : DEFAULT NULL côté SQL
        _reason: args.reason ?? undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contributions"] });
      qc.invalidateQueries({ queryKey: ["contributions_paginated"] });
    },
  });
}

/** Server-side resubmission (owner only, max 3 rejections enforced in DB). */
export function useResubmitContribution() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: string; amount?: number; notes?: string | null }) => {
      const { error } = await supabase.rpc("resubmit_contribution", {
        _contribution_id: args.id,
        // paramètres optionnels : DEFAULT NULL côté SQL
        _amount: args.amount ?? undefined,
        _notes: args.notes ?? undefined,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contributions"] });
      qc.invalidateQueries({ queryKey: ["contributions_paginated"] });
    },
  });
}
