import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_NOTIFICATIONS } from "@/data/demoData";
import type { Notification } from "@/types/cofeel";

export function useNotifications(userId?: string, from = 0, to = 99) {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["notifications", userId, isDemo, from, to],
    enabled: !!userId,
    queryFn: async () => {
      if (isDemo) return DEMO_NOTIFICATIONS;
      const { data, error } = await supabase
        .from("notifications")
        // notification_reads : lectures de l'utilisateur courant uniquement (RLS)
        .select("*, notification_reads(user_id)")
        .order("created_at", { ascending: false })
        .range(from, to);
      if (error) throw error;
      // Annonce générale : « lue » si l'utilisateur l'a marquée ; notification personnelle : indicateur de la ligne
      return (data ?? []).map(({ notification_reads, ...n }) => ({
        ...n,
        read: n.target_user_id ? n.read : (notification_reads?.length ?? 0) > 0,
      })) as Notification[];
    },
  });
}

export function useCreateNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (notif: { icon?: string; title: string; body?: string; target_user_id?: string | null }) => {
      const { error } = await supabase.from("notifications").insert(notif);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.rpc("mark_notifications_read", { _ids: ids });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}
