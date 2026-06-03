import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_PROFILES } from "@/data/demoData";
import type { ProfileWithRole, AppRole } from "@/types/cofeel";

export function useProfiles() {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["profiles", isDemo],
    queryFn: async (): Promise<ProfileWithRole[]> => {
      if (isDemo) return DEMO_PROFILES;
      const [profiles, roles] = await Promise.all([
        supabase.from("profiles").select("*").order("name"),
        supabase.from("user_roles").select("*"),
      ]);
      if (profiles.error) throw profiles.error;
      if (roles.error) throw roles.error;

      const roleMap = new Map<string, AppRole>();
      roles.data.forEach((r) => roleMap.set(r.user_id, r.role as AppRole));

      return profiles.data.map((p) => ({
        ...p,
        role: roleMap.get(p.user_id) || ("taloube" as AppRole),
      }));
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; active?: boolean; name?: string; phone?: string; avatar?: string }) => {
      const { error } = await supabase.from("profiles").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profiles"] }),
  });
}

export function useUpdateUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      const { error } = await supabase.from("user_roles").update({ role }).eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profiles"] }),
  });
}
