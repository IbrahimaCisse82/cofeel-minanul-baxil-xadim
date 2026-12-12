import type { Database, Tables, Enums } from "@/integrations/supabase/types";

// ══════════════════════════════════════════════════════════════════
// APP TYPES
// ══════════════════════════════════════════════════════════════════

export type AppRole = Enums<"app_role">;
export type ContributionStatus = Enums<"contribution_status">;
export type PaymentMethod = Enums<"payment_method">;
export type GroupType = Enums<"group_type">;
export type EventStatus = Enums<"event_status">;

export type Profile = Tables<"profiles">;
export type UserRole = Tables<"user_roles">;
export type Group = Tables<"groups">;
export type EventRow = Tables<"events">;
export type EventObjective = Tables<"event_objectives">;
export type PersonalObjective = Tables<"personal_objectives">;
export type Contribution = Tables<"contributions">;
export type DailyValidation = Tables<"daily_validations">;
export type Notification = Tables<"notifications">;
export type Invitation = Tables<"invitations">;
export type AuditLogRow = Tables<"audit_logs">;
/** Données publiques renvoyées par la RPC get_invitation_by_token */
export type InvitationPreview = Database["public"]["Functions"]["get_invitation_by_token"]["Returns"][number];

export interface NewInvitation {
  role?: AppRole;
  group_id?: string;
  daara_id?: string;
  created_by: string;
  name?: string;
  phone?: string;
}

// Extended types with joined data
export interface ProfileWithRole extends Profile {
  role: AppRole;
}

export interface EventWithObjectives extends EventRow {
  event_objectives: EventObjective[];
  daily_validations: DailyValidation[];
}

// ══════════════════════════════════════════════════════════════════
// INPUT TYPES (formulaires → mutations)
// ══════════════════════════════════════════════════════════════════

export interface NewContribution {
  event_id: string;
  objective_id?: string;
  personal_obj_id?: string;
  /** Informatif : le serveur utilise toujours l'utilisateur connecté */
  user_id: string;
  /** Toujours en FCFA (montant converti si saisi en EUR) */
  amount: number;
  method: PaymentMethod;
  date: string;
  time: string;
  screenshot_name?: string;
  notes?: string;
  currency?: "FCFA" | "EUR";
  /** Montant saisi en euros, uniquement si currency = "EUR" */
  eur_amount?: number;
}

export interface NewEvent {
  title: string;
  description?: string;
  start_date: string;
  end_date: string;
  manager_id?: string;
  collector_id?: string;
  supervisor_id?: string;
  created_by?: string;
}

export interface NewPersonalObjective {
  user_id: string;
  event_id: string;
  title: string;
  target_amount: number;
  note?: string;
}

export interface ObjectiveDraft {
  id?: string;
  title: string;
  target_amount: number;
  collected?: number;
}

export interface ResubmitUpdates {
  amount?: number;
  notes?: string | null;
}

/** Feuille (bottom sheet) ouverte dans l'application */
export type SheetState =
  | { type: "contribute"; event: EventWithObjectives }
  | { type: "objectives"; event: EventWithObjectives }
  | { type: "personal_obj" }
  | null;

// ══════════════════════════════════════════════════════════════════
// ROLE DISPLAY MAP
// ══════════════════════════════════════════════════════════════════

export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: "Super-Admin (Amir International)",
  admin: "Admin (Amir)",
  dieuwrigne_universelle: "Dieuwrigne Universelle",
  dieuwrigne_dynamique: "Dieuwrigne Dynamique",
  dieuwrigne_pilote: "Dieuwrigne Pilote",
  dieuwrigne_polyvant: "Dieuwrigne Polyvant",
  dieuwrigne: "Dieuwrigne",
  taloube: "Taloube",
};

export const ROLE_COLORS: Record<AppRole, string> = {
  super_admin: "#E8B95A",
  admin: "#A78BFA",
  dieuwrigne_universelle: "#34D399",
  dieuwrigne_dynamique: "#60A5FA",
  dieuwrigne_pilote: "#FB923C",
  dieuwrigne_polyvant: "#F472B6",
  dieuwrigne: "#2DD4BF",
  taloube: "#C9963A",
};

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  wave: "Wave",
  orange_money: "Orange Money",
  especes: "Espèces",
  virement: "Virement",
};

export const METHODS: PaymentMethod[] = ["wave", "orange_money", "especes", "virement"];

// ══════════════════════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════════════════════

export const fmt = (n: number): string =>
  new Intl.NumberFormat("fr-SN", { maximumFractionDigits: 0 }).format(n || 0) + " F";

export const pct = (a: number, b: number): number =>
  b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0;

export const today = (): string => new Date().toISOString().split("T")[0];
export const nowT = (): string => new Date().toTimeString().slice(0, 5);

export const isAdmin = (role?: AppRole): boolean =>
  role === "super_admin" || role === "admin";

export const canManage = (userProfileId: string | undefined, event: EventRow): boolean =>
  event.manager_id === userProfileId;

export const canCollect = (userProfileId: string | undefined, event: EventRow): boolean =>
  event.collector_id === userProfileId;

export const canSupervise = (userProfileId: string | undefined, event: EventRow): boolean =>
  event.supervisor_id === userProfileId;

export const relTime = (d: string): string => {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "À l'instant";
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h`;
  return `${Math.floor(m / 1440)}j`;
};
