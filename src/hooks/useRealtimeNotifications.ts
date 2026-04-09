import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

/**
 * Subscribe to realtime INSERT events on the notifications table.
 * When a new notification arrives, invalidate the cache and show a toast.
 */
export function useRealtimeNotifications(userId?: string) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel("realtime-notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          const row = payload.new as { title?: string; body?: string; target_user_id?: string | null };

          // Only show toast if notification targets this user or is global
          if (row.target_user_id && row.target_user_id !== userId) return;

          // Invalidate query cache so the notification list refreshes
          qc.invalidateQueries({ queryKey: ["notifications"] });

          // Show a toast
          toast(row.title || "Nouvelle notification", {
            description: row.body || undefined,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, qc]);
}
