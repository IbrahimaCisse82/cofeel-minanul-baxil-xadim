import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_PERSONAL_OBJECTIVES } from "@/data/demoData";
import type { PersonalObjective } from "@/types/cofeel";

export function usePersonalObjectives() {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["personal_objectives", isDemo],
    queryFn: async () => {
      if (isDemo) return DEMO_PERSONAL_OBJECTIVES;
      const { data, error } = await supabase.from("personal_objectives").select("*");
      if (error) throw error;
      return data as PersonalObjective[];
    },
  });
}

export function useCreatePersonalObjective() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (obj: { user_id: string; event_id: string; title: string; target_amount: number; note?: string }) => {
      const { data, error } = await supabase.from("personal_objectives").insert(obj).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["personal_objectives"] }),
  });
}

export function useDeletePersonalObjective() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("personal_objectives").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["personal_objectives"] }),
  });
}
