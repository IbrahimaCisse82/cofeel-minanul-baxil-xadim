import type {
  ProfileWithRole, EventWithObjectives, Contribution,
  PersonalObjective, Group, Notification, AppRole, PaymentMethod,
  ContributionStatus, Invitation,
} from "@/types/cofeel";

const now = new Date().toISOString();
const today = new Date().toISOString().split("T")[0];
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const dateAgo = (n: number) => daysAgo(n).split("T")[0];

// ── PROFILES ──
export const DEMO_PROFILES: ProfileWithRole[] = [
  { id: "p1", user_id: "demo-user-id", name: "Serigne Modou Kara", email: "kara@cofeel.local", phone: "+221770000000", avatar: "SK", active: true, group_id: "g1", daara_id: null, created_at: daysAgo(90), updated_at: now, role: "super_admin" },
  { id: "p1b", user_id: "demo-admin", name: "Abdou Aziz Ndiaye", email: "aziz@cofeel.local", phone: "+221770000001", avatar: "AN", active: true, group_id: "g1", daara_id: null, created_at: daysAgo(88), updated_at: now, role: "admin" },
  { id: "p2", user_id: "demo-dieuwrigne-u", name: "Sokhna Aïda Diop", email: "aida@cofeel.local", phone: "+221771234567", avatar: "SD", active: true, group_id: "g1", daara_id: "g3", created_at: daysAgo(60), updated_at: now, role: "dieuwrigne_universelle" },
  { id: "p7", user_id: "demo-dieuwrigne-d", name: "Aissatou Diallo", email: "aissatou@cofeel.local", phone: "+221776789012", avatar: "AD", active: true, group_id: "g2", daara_id: "g4", created_at: daysAgo(30), updated_at: now, role: "dieuwrigne_dynamique" },
  { id: "p4", user_id: "demo-dieuwrigne-p", name: "Ibrahima Fall", email: "ibra@cofeel.local", phone: "+221773456789", avatar: "IF", active: true, group_id: "g2", daara_id: null, created_at: daysAgo(45), updated_at: now, role: "dieuwrigne_pilote" },
  { id: "p9", user_id: "demo-dieuwrigne-pv", name: "Mame Diarra Seck", email: "diarra@cofeel.local", phone: "+221779001122", avatar: "MS", active: true, group_id: "g1", daara_id: "g3", created_at: daysAgo(35), updated_at: now, role: "dieuwrigne_polyvant" },
  { id: "p2b", user_id: "demo-dieuwrigne", name: "Moussa Diop", email: "moussa@cofeel.local", phone: "+221771234568", avatar: "MD", active: true, group_id: "g1", daara_id: "g3", created_at: daysAgo(60), updated_at: now, role: "dieuwrigne" },
  { id: "p3", user_id: "demo-taloube", name: "Fatou Ndiaye", email: "fatou@cofeel.local", phone: "+221772345678", avatar: "FN", active: true, group_id: "g1", daara_id: "g3", created_at: daysAgo(55), updated_at: now, role: "taloube" },
  { id: "p5", user_id: "u5", name: "Aminata Sow", email: "aminata@cofeel.local", phone: "+221774567890", avatar: "AS", active: true, group_id: "g2", daara_id: "g4", created_at: daysAgo(40), updated_at: now, role: "taloube" },
  { id: "p6", user_id: "u6", name: "Ousmane Ba", email: "ousmane@cofeel.local", phone: "+221775678901", avatar: "OB", active: false, group_id: "g1", daara_id: null, created_at: daysAgo(80), updated_at: now, role: "taloube" },
  { id: "p8", user_id: "u8", name: "Cheikh Mbaye", email: "cheikh@cofeel.local", phone: "+221777890123", avatar: "CM", active: true, group_id: "g1", daara_id: "g3", created_at: daysAgo(25), updated_at: now, role: "taloube" },
];

// Map of demo account user_ids per role for role-switching
export const DEMO_ACCOUNTS: { userId: string; profileId: string; role: AppRole; name: string; avatar: string }[] = [
  { userId: "demo-user-id", profileId: "p1", role: "super_admin", name: "Serigne Modou Kara", avatar: "SK" },
  { userId: "demo-admin", profileId: "p1b", role: "admin", name: "Abdou Aziz Ndiaye", avatar: "AN" },
  { userId: "demo-dieuwrigne-u", profileId: "p2", role: "dieuwrigne_universelle", name: "Sokhna Aïda Diop", avatar: "SD" },
  { userId: "demo-dieuwrigne-d", profileId: "p7", role: "dieuwrigne_dynamique", name: "Aissatou Diallo", avatar: "AD" },
  { userId: "demo-dieuwrigne-p", profileId: "p4", role: "dieuwrigne_pilote", name: "Ibrahima Fall", avatar: "IF" },
  { userId: "demo-dieuwrigne-pv", profileId: "p9", role: "dieuwrigne_polyvant", name: "Mame Diarra Seck", avatar: "MS" },
  { userId: "demo-dieuwrigne", profileId: "p2b", role: "dieuwrigne", name: "Moussa Diop", avatar: "MD" },
  { userId: "demo-taloube", profileId: "p3", role: "taloube", name: "Fatou Ndiaye", avatar: "FN" },
];

// ── GROUPS ──
export const DEMO_GROUPS: Group[] = [
  { id: "g1", name: "Groupe Touba", type: "groupe", leader_id: "p1", description: "Groupe principal de Touba", created_at: daysAgo(90), updated_at: now },
  { id: "g2", name: "Groupe Dakar", type: "groupe", leader_id: "p4", description: "Groupe de la capitale", created_at: daysAgo(60), updated_at: now },
  { id: "g3", name: "Daara Serigne Touba", type: "daara", leader_id: "p2", description: "Daara affilié au Groupe Touba", created_at: daysAgo(50), updated_at: now },
  { id: "g4", name: "Daara Mbacké", type: "daara", leader_id: "p7", description: "Daara affilié au Groupe Dakar", created_at: daysAgo(35), updated_at: now },
];

// ── EVENTS ──
export const DEMO_EVENTS: EventWithObjectives[] = [
  {
    id: "e1", title: "Collecte Gamou 2026", description: "Grande collecte annuelle pour le Gamou", start_date: dateAgo(30), end_date: dateAgo(-30), status: "active", manager_id: "p1", collector_id: "p2b", supervisor_id: "p4", created_by: "demo-user-id", total_collected: 1_875_000, created_at: daysAgo(30), updated_at: now,
    event_objectives: [
      { id: "eo1", event_id: "e1", title: "Transport délégation", target_amount: 1_000_000, collected: 750_000, created_at: daysAgo(30), updated_at: now },
      { id: "eo2", event_id: "e1", title: "Hébergement", target_amount: 500_000, collected: 425_000, created_at: daysAgo(30), updated_at: now },
      { id: "eo3", event_id: "e1", title: "Restauration", target_amount: 800_000, collected: 700_000, created_at: daysAgo(30), updated_at: now },
    ],
    daily_validations: [
      { id: "dv1", event_id: "e1", date: dateAgo(5), total: 350_000, validated_by: "demo-user-id", validated_at: daysAgo(5) },
      { id: "dv2", event_id: "e1", date: dateAgo(4), total: 275_000, validated_by: "demo-user-id", validated_at: daysAgo(4) },
    ],
  },
  {
    id: "e2", title: "Projet Mosquée Dakar", description: "Construction nouvelle mosquée", start_date: dateAgo(60), end_date: dateAgo(-60), status: "active", manager_id: "p1", collector_id: "p7", supervisor_id: "p2b", created_by: "demo-user-id", total_collected: 3_250_000, created_at: daysAgo(60), updated_at: now,
    event_objectives: [
      { id: "eo4", event_id: "e2", title: "Matériaux de construction", target_amount: 5_000_000, collected: 2_800_000, created_at: daysAgo(60), updated_at: now },
      { id: "eo5", event_id: "e2", title: "Main d'œuvre", target_amount: 2_000_000, collected: 450_000, created_at: daysAgo(60), updated_at: now },
    ],
    daily_validations: [],
  },
  {
    id: "e3", title: "Magal 2025", description: "Collecte pour le Magal passé", start_date: dateAgo(120), end_date: dateAgo(90), status: "closed", manager_id: "p1", collector_id: "p2b", supervisor_id: "p4", created_by: "demo-user-id", total_collected: 2_100_000, created_at: daysAgo(120), updated_at: daysAgo(90),
    event_objectives: [
      { id: "eo6", event_id: "e3", title: "Logistique", target_amount: 2_500_000, collected: 2_100_000, created_at: daysAgo(120), updated_at: daysAgo(90) },
    ],
    daily_validations: [],
  },
];

// ── CONTRIBUTIONS ──
const mkContrib = (id: string, eventId: string, userId: string, amount: number, method: PaymentMethod, daysBack: number, status: ContributionStatus, collOk: boolean, supOk: boolean, objId?: string, notes?: string, rejectionReason?: string, rejectionCount = 0): Contribution => ({
  id, event_id: eventId, user_id: userId, amount, method,
  date: dateAgo(daysBack), time: "14:30", status,
  collector_ok: collOk, supervisor_ok: supOk,
  objective_id: objId || null, personal_obj_id: null,
  screenshot_name: null, notes: notes || null,
  created_at: daysAgo(daysBack), updated_at: daysAgo(daysBack),
  currency: "FCFA", eur_amount: null,
  rejection_reason: rejectionReason || null, rejection_count: rejectionCount,
});

export const DEMO_CONTRIBUTIONS: Contribution[] = [
  mkContrib("c1", "e1", "demo-user-id", 50_000, "wave", 1, "validated", true, true, "eo1", "Ma contribution mensuelle"),
  mkContrib("c2", "e1", "demo-dieuwrigne", 25_000, "orange_money", 2, "validated", true, true, "eo2"),
  mkContrib("c3", "e1", "demo-taloube", 15_000, "especes", 2, "pending_supervisor", true, false, "eo3"),
  mkContrib("c4", "e1", "demo-dieuwrigne-p", 100_000, "virement", 3, "validated", true, true, "eo1"),
  mkContrib("c5", "e1", "u5", 10_000, "wave", 3, "pending_collector", false, false, "eo2"),
  mkContrib("c6", "e1", "u8", 30_000, "wave", 4, "validated", true, true, "eo3"),
  mkContrib("c7", "e1", "demo-user-id", 75_000, "orange_money", 5, "validated", true, true, "eo1"),
  mkContrib("c8", "e2", "demo-user-id", 200_000, "virement", 7, "validated", true, true, "eo4", "Gros versement"),
  mkContrib("c9", "e2", "demo-dieuwrigne", 50_000, "wave", 8, "validated", true, true, "eo4"),
  mkContrib("c10", "e2", "demo-taloube", 25_000, "especes", 10, "pending_supervisor", true, false, "eo5"),
  mkContrib("c11", "e2", "demo-dieuwrigne-p", 150_000, "orange_money", 12, "validated", true, true, "eo4"),
  mkContrib("c12", "e2", "u5", 20_000, "wave", 14, "pending_collector", false, false, "eo5"),
  mkContrib("c13", "e2", "demo-dieuwrigne-d", 80_000, "virement", 15, "validated", true, true, "eo4"),
  mkContrib("c14", "e2", "u8", 35_000, "wave", 18, "rejected", false, false, "eo5", "Capture floue", "Preuve invalide ou illisible", 1),
  mkContrib("c15", "e3", "demo-user-id", 100_000, "wave", 95, "validated", true, true, "eo6"),
  mkContrib("c16", "e3", "demo-dieuwrigne", 75_000, "orange_money", 100, "validated", true, true, "eo6"),
  mkContrib("c17", "e3", "demo-dieuwrigne-p", 200_000, "virement", 105, "validated", true, true, "eo6"),
];

// ── PERSONAL OBJECTIVES ──
export const DEMO_PERSONAL_OBJECTIVES: PersonalObjective[] = [
  { id: "po1", user_id: "demo-user-id", event_id: "e1", title: "Contribuer 200 000 F", target_amount: 200_000, note: "Objectif personnel Gamou", created_at: daysAgo(20), updated_at: now },
  { id: "po2", user_id: "demo-user-id", event_id: "e2", title: "Contribuer 500 000 F", target_amount: 500_000, note: "Pour la mosquée", created_at: daysAgo(50), updated_at: now },
  { id: "po3", user_id: "demo-dieuwrigne", event_id: "e1", title: "100 000 F", target_amount: 100_000, note: null, created_at: daysAgo(15), updated_at: now },
  { id: "po4", user_id: "demo-taloube", event_id: "e1", title: "50 000 F pour Gamou", target_amount: 50_000, note: "Mon objectif", created_at: daysAgo(10), updated_at: now },
];

// ── NOTIFICATIONS ──
export const DEMO_NOTIFICATIONS: Notification[] = [
  { id: "n1", target_user_id: "demo-user-id", title: "Contribution validée", body: "Votre contribution de 50 000 F pour le Gamou a été validée ✅", icon: "✅", read: false, created_at: daysAgo(0.1) },
  { id: "n2", target_user_id: "demo-user-id", title: "Nouvelle contribution", body: "Fatou Ndiaye a contribué 15 000 F (en attente de validation)", icon: "💰", read: false, created_at: daysAgo(0.5) },
  { id: "n3", target_user_id: "demo-user-id", title: "Objectif atteint à 75%", body: "L'objectif Transport délégation a atteint 750 000 F sur 1 000 000 F", icon: "🎯", read: true, created_at: daysAgo(2) },
  { id: "n4", target_user_id: null, title: "Bienvenue Cheikh Mbaye", body: "Un nouveau membre a rejoint le Groupe Touba", icon: "👋", read: true, created_at: daysAgo(25) },
  { id: "n5", target_user_id: "demo-user-id", title: "Rappel validation", body: "2 contributions en attente de votre validation", icon: "⏳", read: false, created_at: daysAgo(1) },
];

// ── INVITATIONS ──
export const DEMO_INVITATIONS: Invitation[] = [
  { id: "inv1", token: "demo-token-1", name: "Abdoulaye Sy", phone: "+221778001122", role: "taloube", group_id: "g1", daara_id: null, used: false, used_by: null, created_by: "demo-user-id", expires_at: daysAgo(-5), created_at: daysAgo(1), sms_count: 0, last_sms_at: null },
  { id: "inv2", token: "demo-token-2", name: "Mariama Gueye", phone: "+221779112233", role: "dieuwrigne", group_id: "g2", daara_id: null, used: true, used_by: "u7", created_by: "demo-user-id", expires_at: daysAgo(-2), created_at: daysAgo(30), sms_count: 0, last_sms_at: null },
];
