import { toast } from "sonner";
import { useState, useCallback, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useAuditLog } from "@/hooks/useAuditLog";
import {
  useProfiles, useGroups, useEvents, useContributions,
  usePersonalObjectives, useNotifications, useCreateContribution,
  useCreateNotification, useResubmitContribution, useForceCloseEvent, useValidateContribution,
  useSaveObjectives, useCreatePersonalObjective, useDeletePersonalObjective,
  useMarkNotificationsRead, useUpdateEvent,
  useInvitations, useCreateInvitation,
} from "@/hooks/useCofeelData";
import {
  fmt, isAdmin,
  ROLE_LABELS, ROLE_COLORS, METHOD_LABELS,
  type NewContribution, type ObjectiveDraft, type SheetState,
} from "@/types/cofeel";
import { hasPermission, canSuperviseEnhanced } from "@/types/permissions";
import { Av } from "@/components/ui-cofeel";
import { StatsSkeleton, PageSkeleton } from "@/components/ui-cofeel/LoadingSkeleton";
import { ThemeToggleButton, useTheme } from "./ThemeToggle";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";

// Page components
import HomePage from "./pages/HomePage";
import EventsPage from "./pages/EventsPage";
import ValidatePage from "./pages/ValidatePage";
import ReportsPage from "./ReportsPage";
import MorePage from "./pages/MorePage";
import MembersPage from "./pages/MembersPage";
import GroupsManager from "./GroupsManager";
import ProfilePage from "./ProfilePage";
import AuditPage from "./pages/AuditPage";
import SettingsPage from "./pages/SettingsPage";

// Sheet components
import { ContributeSheet } from "./sheets/ContributeSheet";
import { ObjectivesSheet } from "./sheets/ObjectivesSheet";
import { PersonalObjSheet } from "./sheets/PersonalObjSheet";

// Onboarding
import OnboardingModal, { hasSeenOnboarding } from "./onboarding/OnboardingModal";

import { useTranslation } from "react-i18next";
import "./cofeel.css";

const PAGE_KEYS: Record<string, string> = {
  home: "nav.home", events: "nav.events", validate: "nav.pageValidation",
  reports: "nav.reports", more: "nav.pageMenu", members: "nav.members",
  groups: "nav.groups", profile: "nav.pageMyProfile", audit: "nav.audit",
  settings: "nav.settings",
};

const ROUTE_TO_PAGE: Record<string, string> = {
  "/": "home", "/home": "home", "/events": "events", "/validate": "validate",
  "/reports": "reports", "/more": "more", "/members": "members",
  "/groups": "groups", "/profile": "profile", "/audit": "audit",
  "/settings": "settings",
};

const PAGE_TO_ROUTE: Record<string, string> = {
  home: "/", events: "/events", validate: "/validate",
  reports: "/reports", more: "/more", members: "/members",
  groups: "/groups", profile: "/profile", audit: "/audit",
  settings: "/settings",
};

const NAV_ITEMS = [
  { id: "home", ic: "🏠", lb: "nav.home" },
  { id: "events", ic: "🎯", lb: "nav.events" },
  { id: "validate", ic: "✅", lb: "nav.validate" },
  { id: "reports", ic: "📊", lb: "nav.reports" },
  { id: "more", ic: "☰", lb: "nav.more" },
] as const;

export default function CofeelApp() {
  const { t } = useTranslation();
  const { user: authUser, profile, signOut, isDemo } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const page = ROUTE_TO_PAGE[location.pathname] || "home";
  const setPage = useCallback((p: string) => {
    navigate(PAGE_TO_ROUTE[p] || "/");
  }, [navigate]);

  const [sheet, setSheet] = useState<SheetState>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const auditLog = useAuditLog();

  const { data: profiles = [], isLoading: loadingProfiles } = useProfiles();
  const { data: groups = [] } = useGroups();
  const { data: events = [], isLoading: loadingEvents } = useEvents();
  const { data: contributions = [], isLoading: loadingContrib } = useContributions();
  const { data: personalObjs = [] } = usePersonalObjectives();
  const { data: notifications = [] } = useNotifications(authUser?.id);
  useRealtimeNotifications(authUser?.id);
  const { data: invitations = [] } = useInvitations();

  const isLoadingData = loadingProfiles || loadingEvents || loadingContrib;

  const createContribution = useCreateContribution();
  const createNotification = useCreateNotification();
  const resubmitContribution = useResubmitContribution();
  const forceCloseEvent = useForceCloseEvent();
  const validateContribution = useValidateContribution();
  const updateEvent = useUpdateEvent();
  const saveObjectives = useSaveObjectives();
  const createPersonalObj = useCreatePersonalObjective();
  const deletePersonalObj = useDeletePersonalObjective();
  const markRead = useMarkNotificationsRead();
  const createInvitation = useCreateInvitation();

  const admin = useMemo(() => profile ? isAdmin(profile.role) : false, [profile]);

  // First-login onboarding (skip in demo mode)
  useEffect(() => {
    if (profile && !isDemo && !hasSeenOnboarding(profile.id)) {
      setShowOnboarding(true);
    }
  }, [profile, isDemo]);

  // Allow replay from Settings via custom event
  useEffect(() => {
    const handler = () => setShowOnboarding(true);
    window.addEventListener("cofeel:replay-onboarding", handler);
    return () => window.removeEventListener("cofeel:replay-onboarding", handler);
  }, []);

  const unreadN = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const pendingV = useMemo(() => {
    if (!profile) return 0;
    return contributions.filter((c) => {
      if (c.supervisor_ok || c.status === "rejected" || c.status === "permanently_rejected" || c.status === "expired") return false;
      const ev = events.find((e) => e.id === c.event_id);
      if (!ev) return false;
      if (admin) return true;
      if (ev.collector_id === profile.id && !c.collector_ok) return true;
      if (canSuperviseEnhanced(profile.id, profile.role, ev) && c.collector_ok && !c.supervisor_ok) return true;
      return false;
    }).length;
  }, [contributions, events, admin, profile]);

  // Audit entries are written only after the server confirms the action succeeded.
  const failToast = useCallback((err: unknown) => {
    toast.error((err as Error)?.message || t("common.error", "Une erreur est survenue"));
  }, [t]);

  const handleContribute = useCallback((data: NewContribution) => {
    if (isDemo) { toast.error(t("demo.unavailable")); setSheet(null); return; }
    createContribution.mutate(data, {
      onSuccess: () => auditLog({ action: "contribution.create", entity_type: "contribution", metadata: { event_id: data.event_id, amount: data.amount, method: data.method } }),
      onError: failToast,
    });
    // Notifications are created server-side by DB triggers (immuables, non falsifiables)
    setSheet(null);
  }, [isDemo, createContribution, auditLog, failToast, t]);

  const handleValidate = useCallback((id: string, type: "collector" | "supervisor") => {
    const action = type === "collector" ? "validate_collector" : "validate_supervisor";
    validateContribution.mutate({ id, action }, {
      onSuccess: () => auditLog({
        action: type === "collector" ? "contribution.validate_collector" : "contribution.validate_supervisor",
        entity_type: "contribution",
        entity_id: id,
      }),
      onError: failToast,
    });
  }, [validateContribution, auditLog, failToast]);

  const handleReject = useCallback((id: string, reason?: string) => {
    const contrib = contributions.find((c) => c.id === id);
    const newCount = (contrib?.rejection_count || 0) + 1;
    validateContribution.mutate({ id, action: "reject", reason }, {
      onSuccess: () => auditLog({
        action: "contribution.reject",
        entity_type: "contribution",
        entity_id: id,
        metadata: { reason, rejection_count: newCount, final: newCount >= 3 },
      }),
      onError: failToast,
    });
  }, [validateContribution, contributions, auditLog, failToast]);

  const handleResubmit = useCallback((id: string, updates: { amount?: number; notes?: string | null }) => {
    if (isDemo) { toast.error(t("demo.unavailable")); return; }
    resubmitContribution.mutate({ id, amount: updates?.amount, notes: updates?.notes }, {
      onSuccess: () => auditLog({ action: "contribution.resubmit", entity_type: "contribution", entity_id: id }),
      onError: failToast,
    });
  }, [resubmitContribution, isDemo, auditLog, failToast, t]);

  const handleStatusChange = useCallback((id: string, status: "active" | "closed") => {
    updateEvent.mutate({ id, status }, {
      onSuccess: () => auditLog({ action: status === "closed" ? "event.close" : "event.reopen", entity_type: "event", entity_id: id }),
      onError: failToast,
    });
  }, [updateEvent, auditLog, failToast]);

  const handleForceClose = useCallback((eventId: string) => {
    if (isDemo) { toast.error(t("demo.unavailable")); return; }
    forceCloseEvent.mutate(eventId, {
      onSuccess: (expired) => auditLog({ action: "event.force_close", entity_type: "event", entity_id: eventId, metadata: { expired_contributions: expired } }),
    });
  }, [forceCloseEvent, isDemo, auditLog, t]);

  const handleSaveObjectives = useCallback((objs: ObjectiveDraft[]) => {
    if (sheet?.type === "objectives") saveObjectives.mutate({ eventId: sheet.event.id, objectives: objs });
    setSheet(null);
  }, [saveObjectives, sheet]);

  if (!profile) return null;

  const navBadges: Record<string, number> = { validate: pendingV, more: unreadN };

  // Navigation adaptée au rôle : l'onglet Validation n'apparaît que pour les rôles
  // habilités à valider (ou s'il reste des éléments à traiter).
  const canValidate =
    admin ||
    hasPermission(profile.role, "validateAsCollector") ||
    hasPermission(profile.role, "validateAsSupervisor") ||
    pendingV > 0;
  const navItems = NAV_ITEMS.filter((n) => n.id !== "validate" || canValidate);

  return (
    <div className="cofeel-app" data-testid="app-shell">
      <div className="pscreen">
        {isDemo && (
          <div data-testid="demo-banner" style={{ background: "linear-gradient(90deg, #E8B95A, #F59E0B)", color: "#06080F", textAlign: "center", padding: "4px 8px", fontSize: 11, fontWeight: 700, letterSpacing: 0.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            🎮 DÉMO — {ROLE_LABELS[profile.role]} ({profile.name})
            <button
              style={{ fontSize: 10, padding: "2px 8px", borderRadius: 8, border: "1px solid #06080F44", background: "#06080F22", cursor: "pointer", color: "#06080F", fontWeight: 700 }}
              onClick={() => {
                const url = `${window.location.origin}/?demo=true&role=${profile.role}`;
                navigator.clipboard.writeText(url).then(() => {
                  import("sonner").then(({ toast }) => toast.success(t("demo.linkCopied")));
                });
              }}
              aria-label={t("demo.shareAria")}
            >
              📤 Partager
            </button>
          </div>
        )}

        {/* TOPBAR */}
        <header className="tb">
          {page === "home" ? (
            <div className="tb-logo">
              <div className="tb-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <text x="2" y="17" fontFamily="Playfair Display,serif" fontWeight="700" fontSize="16" fill="#06080F">C</text>
                  <path d="M17 7.5c-.8-1.2-2.2-1.5-3.2-.5L13 7.8l-.8-.8c-1-.9-2.4-.7-3.2.5-.7 1.1-.4 2.5.6 3.4L13 14l3.4-3.1c1-.9 1.3-2.3.6-3.4z" fill="#EF4444" />
                </svg>
              </div>
              <span className="tb-name">Cofeel</span>
            </div>
          ) : (
            <span className="tb-title" data-testid="page-title">{t(PAGE_KEYS[page] || "nav.home")}</span>
          )}
          <div className="tbr">
            <ThemeToggleButton theme={theme} onToggle={toggleTheme} />
            <div className="upill" onClick={() => setPage("profile")} role="button" tabIndex={0} aria-label="Mon profil" onKeyDown={(e) => e.key === "Enter" && setPage("profile")}>
              <Av init={profile.avatar} color={ROLE_COLORS[profile.role]} size={26} />
              <span className="upill-n">{profile.name.split(" ")[0]}</span>
            </div>
            <button className="ib" style={{ position: "relative" }} onClick={() => setPage("more")} aria-label="Notifications">
              🔔{unreadN > 0 && <div className="nd" />}
            </button>
          </div>
        </header>

        {/* PAGES */}
        {isLoadingData && (page === "home" || page === "events" || page === "validate") ? (
          <div className="screen"><div className="pg">
            <StatsSkeleton />
            <PageSkeleton count={3} type={page === "validate" ? "contribution" : "event"} />
          </div></div>
        ) : (
          <>
            {page === "home" && <HomePage user={profile} events={events} contributions={contributions} personalObjs={personalObjs} setSheet={setSheet} />}
            {page === "events" && <EventsPage user={profile} events={events} contributions={contributions} profiles={profiles} setSheet={setSheet} onStatusChange={handleStatusChange} onForceClose={handleForceClose} />}
            {page === "validate" && (canValidate ? (
              <ValidatePage user={profile} events={events} contributions={contributions} profiles={profiles} onValidate={handleValidate} onReject={handleReject} onResubmit={handleResubmit} />
            ) : (
              <div className="screen"><div className="pg"><div className="card cp2"><div className="empty"><div className="empty-ic">🔒</div><div className="empty-t">{t("validate.noAccess", "Aucune validation ne vous est attribuée.")}</div></div></div></div></div>
            ))}
          </>
        )}
        {page === "reports" && <ReportsPage profiles={profiles} events={events} contributions={contributions} />}
        {page === "more" && <MorePage user={profile} notifications={notifications} profiles={profiles} groups={groups} invitations={invitations} onMarkRead={(ids) => markRead.mutate(ids)} onSignOut={signOut} onCreateInvitation={(inv) => createInvitation.mutateAsync(inv)} onOpenMembers={() => setPage("members")} onOpenGroups={() => setPage("groups")} onOpenAudit={() => setPage("audit")} onOpenSettings={() => setPage("settings")} />}
        {page === "members" && (loadingProfiles ? <div className="screen"><div className="pg"><PageSkeleton count={5} type="member" /></div></div> : <MembersPage user={profile} profiles={profiles} groups={groups} onBack={() => setPage("more")} />)}
        {page === "groups" && <GroupsManager groups={groups} profiles={profiles} onBack={() => setPage("more")} />}
        {page === "profile" && <ProfilePage user={profile} onBack={() => setPage("home")} />}
        {page === "audit" && <AuditPage profiles={profiles} onBack={() => setPage("more")} />}
        {page === "settings" && <SettingsPage user={profile} onBack={() => setPage("more")} />}

        {/* SHEETS */}
        {sheet?.type === "contribute" && <ContributeSheet event={sheet.event} userId={authUser!.id} personalObjs={personalObjs} contributions={contributions} onClose={() => setSheet(null)} onSubmit={handleContribute} />}
        {sheet?.type === "objectives" && <ObjectivesSheet event={sheet.event} onClose={() => setSheet(null)} onSave={handleSaveObjectives} />}
        {sheet?.type === "personal_obj" && <PersonalObjSheet userId={authUser!.id} events={events} personalObjs={personalObjs} onClose={() => setSheet(null)} onCreate={(o) => createPersonalObj.mutate(o)} onDelete={(id) => deletePersonalObj.mutate(id)} />}

        {/* ONBOARDING */}
        {showOnboarding && profile && (
          <OnboardingModal user={profile} onClose={() => setShowOnboarding(false)} />
        )}

        {/* BOTTOM NAV */}
        <nav className="bnav" role="tablist" aria-label="Navigation principale">
          {navItems.map((n) => {
            const badge = navBadges[n.id] || 0;
            return (
              <div key={n.id} data-testid={`nav-${n.id}`} className={`bni${page === n.id ? " on" : ""}`} onClick={() => setPage(n.id)} role="tab" tabIndex={0} aria-label={t(n.lb)} aria-selected={page === n.id} onKeyDown={(e) => e.key === "Enter" && setPage(n.id)}>
                {badge > 0 && <div className="nbadge">{badge}</div>}
                <div className="bni-ic">{n.ic}</div>
                <div className="bni-lb" style={{ color: page === n.id ? "var(--gold)" : "var(--muted)" }}>{t(n.lb)}</div>
              </div>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
