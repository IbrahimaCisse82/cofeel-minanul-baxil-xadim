import type { AppRole, EventRow } from "@/types/cofeel";

// ══════════════════════════════════════════════════════════════════
// PERMISSIONS MATRIX
// ══════════════════════════════════════════════════════════════════

export interface PermissionSet {
  createEvent: boolean;
  closeEvent: boolean;
  forceCloseEvent: boolean;
  manageMembers: boolean;
  manageInvitations: boolean;
  manageGroups: boolean;
  validateAsCollector: boolean;
  validateAsSupervisor: boolean;
  viewAllReports: boolean;
  viewIntermediateReports: boolean;
  contribute: boolean;
  viewAuditLog: boolean;
  manageExchangeRate: boolean;
}

export const PERMISSIONS_MATRIX: Record<AppRole, PermissionSet> = {
  super_admin: {
    createEvent: true, closeEvent: true, forceCloseEvent: true,
    manageMembers: true, manageInvitations: true, manageGroups: true,
    validateAsCollector: true, validateAsSupervisor: true,
    viewAllReports: true, viewIntermediateReports: true,
    contribute: true, viewAuditLog: true, manageExchangeRate: true,
  },
  admin: {
    createEvent: true, closeEvent: true, forceCloseEvent: true,
    manageMembers: true, manageInvitations: true, manageGroups: true,
    validateAsCollector: true, validateAsSupervisor: true,
    viewAllReports: true, viewIntermediateReports: true,
    contribute: true, viewAuditLog: true, manageExchangeRate: true,
  },
  dieuwrigne_universelle: {
    createEvent: false, closeEvent: false, forceCloseEvent: false,
    manageMembers: false, manageInvitations: false, manageGroups: false,
    validateAsCollector: false, validateAsSupervisor: true, // across ALL events
    viewAllReports: true, viewIntermediateReports: true,
    contribute: true, viewAuditLog: false, manageExchangeRate: false,
  },
  dieuwrigne_dynamique: {
    createEvent: false, closeEvent: false, forceCloseEvent: false,
    manageMembers: false, manageInvitations: false, manageGroups: true, // multiple groups
    validateAsCollector: false, validateAsSupervisor: true, // supervise collectors in their groups
    viewAllReports: false, viewIntermediateReports: true,
    contribute: true, viewAuditLog: false, manageExchangeRate: false,
  },
  dieuwrigne_pilote: {
    createEvent: false, closeEvent: false, forceCloseEvent: false,
    manageMembers: false, manageInvitations: false, manageGroups: false,
    validateAsCollector: true, validateAsSupervisor: false,
    viewAllReports: false, viewIntermediateReports: false,
    contribute: true, viewAuditLog: false, manageExchangeRate: false,
  },
  dieuwrigne_polyvant: {
    createEvent: false, closeEvent: false, forceCloseEvent: false,
    manageMembers: false, manageInvitations: false, manageGroups: false,
    validateAsCollector: true, // context-dependent: acts as collector OR supervisor per event
    validateAsSupervisor: true, // assigned by admin on per-event basis
    viewAllReports: false, viewIntermediateReports: false,
    contribute: true, viewAuditLog: false, manageExchangeRate: false,
  },
  dieuwrigne: {
    createEvent: false, closeEvent: false, forceCloseEvent: false,
    manageMembers: false, manageInvitations: false, manageGroups: false,
    validateAsCollector: true, validateAsSupervisor: false,
    viewAllReports: false, viewIntermediateReports: false,
    contribute: true, viewAuditLog: false, manageExchangeRate: false,
  },
  taloube: {
    createEvent: false, closeEvent: false, forceCloseEvent: false,
    manageMembers: false, manageInvitations: false, manageGroups: false,
    validateAsCollector: false, validateAsSupervisor: false,
    viewAllReports: false, viewIntermediateReports: false,
    contribute: true, viewAuditLog: false, manageExchangeRate: false,
  },
};

export const PERMISSION_LABELS: Record<keyof PermissionSet, string> = {
  createEvent: "Créer des événements",
  closeEvent: "Clôturer des événements",
  forceCloseEvent: "Forcer la clôture",
  manageMembers: "Gérer les membres",
  manageInvitations: "Gérer les invitations",
  manageGroups: "Gérer les groupes",
  validateAsCollector: "Valider (collecteur)",
  validateAsSupervisor: "Valider (superviseur)",
  viewAllReports: "Voir tous les rapports",
  viewIntermediateReports: "Rapports intermédiaires",
  contribute: "Contribuer",
  viewAuditLog: "Voir le journal d'audit",
  manageExchangeRate: "Gérer le taux de change",
};

/** Check if role has a specific permission */
export function hasPermission(role: AppRole, permission: keyof PermissionSet): boolean {
  return PERMISSIONS_MATRIX[role]?.[permission] ?? false;
}

/** 
 * Enhanced canCollect: checks assigned collector OR role-based permission.
 * dieuwrigne_universelle can supervise ALL events.
 * dieuwrigne_polyvant can collect/supervise based on event assignment.
 */
export function canCollectEnhanced(userProfileId: string | undefined, userRole: AppRole, event: EventRow): boolean {
  if (!userProfileId) return false;
  // Directly assigned as collector
  if (event.collector_id === userProfileId) return true;
  // Admin can always
  if (userRole === "super_admin" || userRole === "admin") return true;
  return false;
}

export function canSuperviseEnhanced(userProfileId: string | undefined, userRole: AppRole, event: EventRow): boolean {
  if (!userProfileId) return false;
  // Directly assigned as supervisor
  if (event.supervisor_id === userProfileId) return true;
  // Admin can always
  if (userRole === "super_admin" || userRole === "admin") return true;
  // dieuwrigne_universelle can supervise ALL events
  if (userRole === "dieuwrigne_universelle") return true;
  return false;
}

/** Rejection reasons */
export const REJECTION_REASONS = [
  "Preuve invalide ou illisible",
  "Montant incorrect",
  "Méthode de paiement erronée",
  "Doublon détecté",
  "Autre",
] as const;

export type RejectionReason = typeof REJECTION_REASONS[number];
