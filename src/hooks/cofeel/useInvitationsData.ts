import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_INVITATIONS } from "@/data/demoData";

export function useInvitations() {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["invitations", isDemo],
    queryFn: async () => {
      if (isDemo) return DEMO_INVITATIONS;
      const { data, error } = await supabase
        .from("invitations")
        .select("*")
        .order("created_at", { ascending: false })
        .range(0, 49);
      if (error) throw error;
      return data as any[];
    },
  });
}

export function useCreateInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inv: {
      role?: string; group_id?: string; daara_id?: string;
      created_by: string; name?: string; phone?: string;
    }) => {
      const { data, error } = await supabase
        .from("invitations")
        .insert(inv as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["invitations"] }),
  });
}
