import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_GROUPS } from "@/data/demoData";
import type { Group, GroupType } from "@/types/cofeel";

export function useGroups() {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["groups", isDemo],
    queryFn: async () => {
      if (isDemo) return DEMO_GROUPS;
      const { data, error } = await supabase.from("groups").select("*").order("name");
      if (error) throw error;
      return data as Group[];
    },
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (group: { name: string; type: GroupType; description?: string; leader_id?: string }) => {
      const { data, error } = await supabase.from("groups").insert(group).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["groups"] }),
  });
}
