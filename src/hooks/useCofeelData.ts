import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  DEMO_PROFILES, DEMO_GROUPS, DEMO_EVENTS, DEMO_CONTRIBUTIONS,
  DEMO_PERSONAL_OBJECTIVES, DEMO_NOTIFICATIONS, DEMO_INVITATIONS,
} from "@/data/demoData";
import type {
  Profile, Group, EventRow, EventObjective, Contribution,
  PersonalObjective, Notification, DailyValidation,
  EventWithObjectives, ProfileWithRole, AppRole, PaymentMethod,
  ContributionStatus,
} from "@/types/cofeel";

// ══════════════════════════════════════════════════════════════════
// PROFILES
// ══════════════════════════════════════════════════════════════════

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
      const { error } = await supabase
        .from("user_roles")
        .update({ role })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profiles"] }),
  });
}

// ══════════════════════════════════════════════════════════════════
// GROUPS
// ══════════════════════════════════════════════════════════════════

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
    mutationFn: async (group: { name: string; type: string; description?: string; leader_id?: string }) => {
      const { data, error } = await supabase.from("groups").insert(group as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["groups"] }),
  });
}

// ══════════════════════════════════════════════════════════════════
// EVENTS (with objectives & daily validations)
// ══════════════════════════════════════════════════════════════════

export function useEvents() {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["events", isDemo],
    queryFn: async (): Promise<EventWithObjectives[]> => {
      if (isDemo) return DEMO_EVENTS;
      const { data, error } = await supabase
        .from("events")
        .select("*, event_objectives(*), daily_validations(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as EventWithObjectives[];
    },
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (event: {
      title: string; description?: string; start_date: string; end_date: string;
      manager_id?: string; collector_id?: string; supervisor_id?: string; created_by?: string;
    }) => {
      const { data, error } = await supabase.from("events").insert(event).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<EventRow> & { id: string }) => {
      const { error } = await supabase.from("events").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

// ══════════════════════════════════════════════════════════════════
// EVENT OBJECTIVES
// ══════════════════════════════════════════════════════════════════

export function useSaveObjectives() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ eventId, objectives }: { eventId: string; objectives: { id?: string; title: string; target_amount: number; collected?: number }[] }) => {
      // Delete existing and re-insert
      await supabase.from("event_objectives").delete().eq("event_id", eventId);
      if (objectives.length > 0) {
        const { error } = await supabase.from("event_objectives").insert(
          objectives.map((o) => ({ event_id: eventId, title: o.title, target_amount: o.target_amount, collected: o.collected || 0 }))
        );
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

// ══════════════════════════════════════════════════════════════════
// CONTRIBUTIONS (paginated)
// ══════════════════════════════════════════════════════════════════

export function useContributions(from = 0, to = 999) {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["contributions", isDemo, from, to],
    queryFn: async () => {
      if (isDemo) return DEMO_CONTRIBUTIONS;
      const { data, error, count } = await supabase
        .from("contributions")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(from, to);
      if (error) throw error;
      return { data: data as Contribution[], count: count ?? 0 };
    },
    select: (result) => {
      if (Array.isArray(result)) return result as Contribution[];
      return result.data;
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
    mutationFn: async (contrib: {
      event_id: string; objective_id?: string; personal_obj_id?: string;
      user_id: string; amount: number; method: PaymentMethod;
      date: string; time: string; screenshot_name?: string; notes?: string;
    }) => {
      const { data, error } = await supabase.from("contributions").insert(contrib).select().single();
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
      const { error } = await supabase.from("contributions").update(updates as any).eq("id", id);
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
      const { data, error } = await (supabase.rpc as any)("validate_contribution", {
        _contribution_id: args.id,
        _action: args.action,
        _reason: args.reason ?? null,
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

// ══════════════════════════════════════════════════════════════════
// PERSONAL OBJECTIVES
// ══════════════════════════════════════════════════════════════════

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

// ══════════════════════════════════════════════════════════════════
// NOTIFICATIONS (paginated)
// ══════════════════════════════════════════════════════════════════

export function useNotifications(userId?: string, from = 0, to = 99) {
  const { isDemo } = useAuth();
  return useQuery({
    queryKey: ["notifications", userId, isDemo, from, to],
    enabled: !!userId,
    queryFn: async () => {
      if (isDemo) return DEMO_NOTIFICATIONS;
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .range(from, to);
      if (error) throw error;
      return data as Notification[];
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
      const { error } = await supabase.from("notifications").update({ read: true }).in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

// ══════════════════════════════════════════════════════════════════
// DAILY VALIDATIONS
// ══════════════════════════════════════════════════════════════════

export function useCreateDailyValidation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (val: { event_id: string; date: string; total: number; validated_by: string }) => {
      const { error } = await supabase.from("daily_validations").insert(val);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

// ══════════════════════════════════════════════════════════════════
// INVITATIONS
// ══════════════════════════════════════════════════════════════════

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
