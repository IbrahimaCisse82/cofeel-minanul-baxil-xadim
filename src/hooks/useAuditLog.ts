import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCallback } from "react";
import type { Json } from "@/integrations/supabase/types";

export type AuditAction =
  | "contribution.validate_collector"
  | "contribution.validate_supervisor"
  | "contribution.reject"
  | "contribution.resubmit"
  | "contribution.create"
  | "contribution.expire"
  | "event.close"
  | "event.force_close"
  | "event.reopen"
  | "member.deactivate"
  | "member.activate"
  | "member.role_change"
  | "invitation.create"
  | "settings.exchange_rate";

interface AuditEntry {
  action: AuditAction;
  entity_type: string;
  entity_id?: string;
  metadata?: Record<string, unknown>;
}

export function useAuditLog() {
  const { user, isDemo } = useAuth();

  const mutation = useMutation({
    mutationFn: async (entry: AuditEntry & { user_id: string }) => {
      const { error } = await supabase.from("audit_logs").insert([{
        user_id: entry.user_id,
        action: entry.action,
        entity_type: entry.entity_type,
        entity_id: entry.entity_id ?? null,
        metadata: (entry.metadata ?? {}) as Json,
      }]);
      if (error) console.error("Audit log error:", error);
    },
  });

  const log = useCallback(
    (entry: AuditEntry) => {
      if (isDemo || !user?.id) return;
      mutation.mutate({ ...entry, user_id: user.id });
    },
    [isDemo, user?.id, mutation]
  );

  return log;
}
