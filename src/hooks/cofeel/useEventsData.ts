import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEMO_EVENTS } from "@/data/demoData";
import type { EventRow, EventWithObjectives } from "@/types/cofeel";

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

export function useSaveObjectives() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ eventId, objectives }: { eventId: string; objectives: { id?: string; title: string; target_amount: number; collected?: number }[] }) => {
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

export function useCreateDailyValidation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (val: { event_id: string; date: string; total: number; validated_by: string }) => {
      const { error } = await supabase.from("daily_validations").insert(val);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["events"] }),
  });
}

/** Atomic force-close: expires pending contributions + closes event in one transaction. */
export function useForceCloseEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (eventId: string) => {
      const { data, error } = await (supabase.rpc as any)("force_close_event", { _event_id: eventId });
      if (error) throw error;
      return data as number;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["events"] });
      qc.invalidateQueries({ queryKey: ["contributions"] });
      qc.invalidateQueries({ queryKey: ["contributions_paginated"] });
    },
  });
}
