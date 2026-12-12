import { useState, useCallback, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Av, RoleBadge } from "@/components/ui-cofeel";
import {
  isAdmin, relTime, ROLE_LABELS, ROLE_COLORS,
  type ProfileWithRole, type Group, type AppRole, type Invitation, type NewInvitation,
  type Notification as NotifType,
} from "@/types/cofeel";

const INVITE_COUNTRIES = [
  { flag: "🇸🇳", code: "+221", placeholder: "77 123 45 67" },
  { flag: "🇫🇷", code: "+33", placeholder: "6 12 34 56 78" },
  { flag: "🇲🇷", code: "+222", placeholder: "22 12 34 56" },
  { flag: "🇨🇦", code: "+1", placeholder: "514 123 4567" },
] as const;

interface Props {
  user: ProfileWithRole;
  notifications: NotifType[];
  profiles: ProfileWithRole[];
  groups: Group[];
  invitations: Invitation[];
  onMarkRead: (ids: string[]) => void;
  onSignOut: () => void;
  onCreateInvitation: (inv: NewInvitation) => Promise<Invitation>;
  onOpenMembers: () => void;
  onOpenGroups: () => void;
  onOpenAudit: () => void;
  onOpenSettings: () => void;
}

// ── Reusable collapsible section ────────────────────────────────────
interface SectionProps {
  icon: string;
  title: string;
  badge?: number | string;
  defaultOpen?: boolean;
  collapsible?: boolean;
  children: ReactNode;
  action?: ReactNode;
}

function Section({ icon, title, badge, defaultOpen = true, collapsible = true, children, action }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card cp2" style={{ marginBottom: 12, padding: 0, overflow: "hidden" }}>
      <button
        type="button"
        onClick={() => collapsible && setOpen((o) => !o)}
        aria-expanded={open}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10,
          padding: "12px 14px", background: "transparent", border: "none",
          cursor: collapsible ? "pointer" : "default", color: "var(--fg)",
          borderBottom: open ? "1px solid var(--bd)" : "none",
        }}
      >
        <span style={{ fontSize: 18 }} aria-hidden>{icon}</span>
        <span style={{ flex: 1, textAlign: "left", fontSize: 13, fontWeight: 800, letterSpacing: 0.2 }}>
          {title}
        </span>
        {badge !== undefined && badge !== 0 && (
          <span style={{
            background: "var(--gold)", color: "#06080F",
            fontSize: 10, fontWeight: 800, padding: "2px 8px",
            borderRadius: 10, minWidth: 20, textAlign: "center",
          }}>{badge}</span>
        )}
        {action}
        {collapsible && (
          <span style={{ fontSize: 10, color: "var(--muted)", marginLeft: 4 }}>
            {open ? "▼" : "▶"}
          </span>
        )}
      </button>
      {open && <div style={{ padding: 12 }}>{children}</div>}
    </div>
  );
}

// ── Tile button ─────────────────────────────────────────────────────
function Tile({ icon, label, hint, onClick }: { icon: string; label: string; hint?: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", display: "flex", alignItems: "center", gap: 12,
        padding: "10px 12px", background: "rgba(232,185,90,0.06)",
        border: "1px solid rgba(232,185,90,0.18)", borderRadius: 10,
        marginBottom: 8, cursor: "pointer", textAlign: "left", color: "var(--fg)",
      }}
    >
      <span style={{ fontSize: 20 }} aria-hidden>{icon}</span>
      <span style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 700 }}>{label}</div>
        {hint && <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 1 }}>{hint}</div>}
      </span>
      <span style={{ color: "var(--gold)", fontSize: 14 }}>›</span>
    </button>
  );
}

export default function MorePage({
  user, notifications, profiles, groups, invitations,
  onMarkRead, onSignOut, onCreateInvitation, onOpenMembers, onOpenGroups,
  onOpenAudit, onOpenSettings,
}: Props) {
  const { t } = useTranslation();
  const [showInvite, setShowInvite] = useState(false);
  const [invRole, setInvRole] = useState<AppRole>("taloube");
  const [invGroupId, setInvGroupId] = useState("");
  const [invName, setInvName] = useState("");
  const [invPhone, setInvPhone] = useState("");
  const [invCountryIdx, setInvCountryIdx] = useState(0);
  const [copiedToken, setCopiedToken] = useState("");
  const [sendingSmS, setSendingSms] = useState("");
  const [smsSent, setSmsSent] = useState("");
  const [creating, setCreating] = useState(false);

  const myN = useMemo(() => [...notifications].sort((a, b) => b.created_at.localeCompare(a.created_at)), [notifications]);
  const unread = useMemo(() => myN.filter((n) => !n.read), [myN]);
  const pendingInvites = useMemo(() => invitations.filter((i) => !i.used).length, [invitations]);

  const admin = isAdmin(user.role);
  const leaderGroups = useMemo(() => groups.filter((g) => {
    const leaderProfile = profiles.find((p) => p.id === g.leader_id);
    return leaderProfile?.user_id === user.user_id;
  }), [groups, profiles, user.user_id]);
  const canInvite = admin || leaderGroups.length > 0;

  const getFullPhone = useCallback(() => {
    const digits = invPhone.replace(/\D/g, "");
    return digits ? INVITE_COUNTRIES[invCountryIdx].code + digits : "";
  }, [invPhone, invCountryIdx]);

  const getInviteLink = useCallback((token: string) => {
    return `${window.location.origin}/invite?token=${token}`;
  }, []);

  // Le serveur retrouve le numéro, le nom et le lien à partir du jeton d'invitation :
  // il n'envoie jamais un texte ou un lien fourni par le client.
  const sendSms = useCallback(async (phone: string, token: string) => {
    setSendingSms(phone);
    try {
      const res = await supabase.functions.invoke("send-invitation-sms", { body: { token } });
      if (res.error) throw res.error;
      if (res.data?.error) throw new Error(res.data.error);
      setSmsSent(phone);
      setTimeout(() => setSmsSent(""), 3000);
    } catch (e) {
      console.error("SMS send error:", e);
      toast.error((e instanceof Error && e.message) || t("more.smsError"));
    }
    setSendingSms("");
  }, [t]);

  const openWhatsApp = useCallback((phone: string, link: string, name?: string) => {
    const greeting = name ? `Salam ${name} !` : "Salam !";
    const text = `${greeting}\nVous êtes invité(e) à rejoindre Cofeel. Cliquez sur ce lien pour vous inscrire :\n${link}`;
    const url = `https://wa.me/${phone.replace("+", "")}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const resetForm = useCallback(() => {
    setInvName(""); setInvPhone(""); setShowInvite(false); setCreating(false);
  }, []);

  const handleCreateInvite = useCallback(async () => {
    const fullPhone = getFullPhone();
    if (!fullPhone) return;
    setCreating(true);
    try {
      const result = await onCreateInvitation({
        role: invRole, group_id: invGroupId || (admin ? undefined : leaderGroups[0]?.id),
        created_by: user.user_id, name: invName || undefined, phone: fullPhone,
      });
      if (result?.token) await sendSms(fullPhone, result.token);
    } catch (e) {
      console.error("Invitation error:", e);
      toast.error((e instanceof Error && e.message) || t("more.inviteError"));
    }
    resetForm();
  }, [getFullPhone, onCreateInvitation, invRole, invGroupId, admin, leaderGroups, user.user_id, invName, sendSms, resetForm, t]);

  const handleCreateAndWhatsApp = useCallback(async () => {
    const fullPhone = getFullPhone();
    if (!fullPhone) return;
    setCreating(true);
    try {
      const result = await onCreateInvitation({
        role: invRole, group_id: invGroupId || (admin ? undefined : leaderGroups[0]?.id),
        created_by: user.user_id, name: invName || undefined, phone: fullPhone,
      });
      if (result?.token) openWhatsApp(fullPhone, getInviteLink(result.token), invName);
    } catch (e) {
      console.error("Invitation error:", e);
      toast.error((e instanceof Error && e.message) || t("more.inviteError"));
    }
    resetForm();
  }, [getFullPhone, onCreateInvitation, invRole, invGroupId, admin, leaderGroups, user.user_id, invName, getInviteLink, openWhatsApp, resetForm, t]);

  const copyLink = useCallback((token: string) => {
    navigator.clipboard.writeText(getInviteLink(token));
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(""), 2000);
  }, [getInviteLink]);

  return (
    <div className="screen">
      <div className="pg">
        {/* ── Profile card ─────────────────────────────────────── */}
        <div className="card cp2" style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 12 }}>
          <Av init={user.avatar} color={ROLE_COLORS[user.role]} size={52} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{user.name}</div>
            <div style={{ marginTop: 3 }}><RoleBadge role={user.role} /></div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user.email} · {user.phone}
            </div>
          </div>
        </div>

        {/* ── 🔔 Notifications ─────────────────────────────────── */}
        <Section
          icon="🔔"
          title={t("more.notifications")}
          badge={unread.length || undefined}
          defaultOpen={unread.length > 0}
        >
          {unread.length > 0 && (
            <button
              className="btn bo sm"
              style={{ width: "100%", marginBottom: 10 }}
              onClick={() => onMarkRead(unread.map((n) => n.id))}
            >
              {t("more.markAllRead", { count: unread.length })}
            </button>
          )}
          {myN.length === 0 ? (
            <div className="empty" style={{ padding: "16px 0" }}>
              <div className="empty-ic">🔔</div>
              <div className="empty-t">{t("more.noNotification")}</div>
            </div>
          ) : (
            myN.slice(0, 20).map((n) => (
              <div key={n.id} className={`ni${!n.read ? " unr" : ""}`}>
                <div className="ni-ic">{n.icon}</div>
                <div style={{ flex: 1 }}>
                  <div className="ni-t">{n.title}</div>
                  <div className="ni-b">{n.body}</div>
                  <div className="ni-d">{relTime(n.created_at)}</div>
                </div>
                {!n.read && <div style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--gold)", flexShrink: 0, marginTop: 4 }} />}
              </div>
            ))
          )}
        </Section>

        {/* ── ⚡ Administration ─────────────────────────────────── */}
        {admin && (
          <Section icon="⚡" title={t("more.administration")} defaultOpen={true}>
            <Tile icon="👥" label={t("more.manageMembers")} hint={t("more.manageMembersHint")} onClick={onOpenMembers} />
            <Tile icon="🏘️" label={t("more.manageGroups")} hint={t("more.manageGroupsHint")} onClick={onOpenGroups} />
            <Tile icon="📋" label={t("more.auditLog")} hint={t("more.auditLogHint")} onClick={onOpenAudit} />
          </Section>
        )}

        {/* ── 📨 Invitations ───────────────────────────────────── */}
        {canInvite && (
          <Section
            icon="📨"
            title={t("more.invitations")}
            badge={pendingInvites || undefined}
            defaultOpen={false}
          >
            {!showInvite ? (
              <button className="btn bg" style={{ width: "100%", marginBottom: 10 }} onClick={() => setShowInvite(true)}>
                {t("more.inviteMember")}
              </button>
            ) : (
              <div className="card cp2" style={{ marginBottom: 10 }}>
                <div className="fg">
                  <label className="fl">{t("more.nameOptional")}</label>
                  <input className="fi" value={invName} onChange={(e) => setInvName(e.target.value)} placeholder={t("more.namePlaceholder")} />
                </div>
                <div className="fg">
                  <label className="fl">{t("more.phoneRequired")}</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
                    <button
                      type="button"
                      onClick={() => setInvCountryIdx((i) => (i + 1) % INVITE_COUNTRIES.length)}
                      style={{
                        display: "flex", alignItems: "center", gap: 4,
                        padding: "0 10px", height: 40, background: "rgba(232,185,90,0.08)",
                        border: "1px solid rgba(232,185,90,0.18)", borderRight: "none",
                        borderRadius: "8px 0 0 8px", fontSize: 14, fontWeight: 600,
                        color: "var(--gold)", whiteSpace: "nowrap", cursor: "pointer",
                      }}
                    >
                      {INVITE_COUNTRIES[invCountryIdx].flag} {INVITE_COUNTRIES[invCountryIdx].code}
                    </button>
                    <input
                      className="fi" type="tel" value={invPhone}
                      onChange={(e) => setInvPhone(e.target.value)}
                      placeholder={INVITE_COUNTRIES[invCountryIdx].placeholder}
                      inputMode="numeric"
                      style={{ borderRadius: "0 8px 8px 0", borderLeft: "none" }}
                    />
                  </div>
                </div>
                {admin && (
                  <div className="fg">
                    <label className="fl">{t("more.role")}</label>
                    <select className="fi" value={invRole} onChange={(e) => setInvRole(e.target.value as AppRole)}>
                      {(Object.keys(ROLE_LABELS) as AppRole[]).map((r) => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="fg">
                  <label className="fl">{t("more.group")}</label>
                  <select className="fi" value={invGroupId} onChange={(e) => setInvGroupId(e.target.value)}>
                    {admin && <option value="">{t("more.none")}</option>}
                    {(admin ? groups : leaderGroups).map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn bg sm" style={{ flex: 1, minWidth: 120 }} disabled={!invPhone.trim() || creating} onClick={handleCreateInvite}>
                    {creating ? t("more.sending") : t("more.sms")}
                  </button>
                  <button
                    className="btn sm"
                    style={{ flex: 1, minWidth: 120, background: "#25D366", color: "#fff", border: "none", fontWeight: 700, borderRadius: 10, cursor: "pointer" }}
                    disabled={!invPhone.trim() || creating}
                    onClick={handleCreateAndWhatsApp}
                  >
                    {creating ? t("more.sending") : t("more.whatsapp")}
                  </button>
                </div>
                <button className="btn bo sm" style={{ marginTop: 8, width: "100%" }} onClick={() => setShowInvite(false)}>{t("common.cancel")}</button>
              </div>
            )}

            {invitations.length > 0 && (
              <div>
                {invitations.slice(0, 10).map((inv) => (
                  <div key={inv.id} className="card cp2" style={{ marginBottom: 6, padding: "10px 12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>
                          {inv.name || t("more.noName")}{" "}
                          <span style={{ fontSize: 10, color: inv.used ? "var(--green)" : "var(--gold)", fontWeight: 600 }}>
                            {inv.used ? t("more.used") : t("more.pending")}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--muted)" }}>
                          {inv.phone && <span>{inv.phone} · </span>}
                          {ROLE_LABELS[inv.role as AppRole] || inv.role} · {relTime(inv.created_at)}
                        </div>
                      </div>
                    </div>
                    {!inv.used && (
                      <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                        <button
                          className="btn bo xs" style={{ fontSize: 10 }}
                          disabled={sendingSmS === inv.token}
                          onClick={() => inv.phone && sendSms(inv.phone, inv.token)}
                        >
                          {sendingSmS === inv.token ? "⏳" : smsSent === inv.phone ? t("more.sent") : t("more.sms")}
                        </button>
                        <button
                          className="btn xs"
                          style={{ fontSize: 10, background: "#25D366", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, padding: "4px 10px" }}
                          onClick={() => inv.phone && openWhatsApp(inv.phone, getInviteLink(inv.token), inv.name)}
                        >
                          {t("more.whatsapp")}
                        </button>
                        <button
                          className="btn bo xs" style={{ fontSize: 10 }}
                          onClick={() => copyLink(inv.token)}
                        >
                          {copiedToken === inv.token ? t("more.copied") : t("more.copy")}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Section>
        )}

        {/* ── ⚙️ Préférences ───────────────────────────────────── */}
        <Section icon="⚙️" title={t("more.preferences")} defaultOpen={false}>
          <Tile icon="🌐" label={t("more.settingsTile")} hint={t("more.settingsHint")} onClick={onOpenSettings} />
        </Section>

        {/* ── 🚪 Déconnexion ──────────────────────────────────── */}
        <button
          className="btn br"
          style={{ width: "100%", marginTop: 4 }}
          onClick={onSignOut}
        >
          {t("more.signOut")}
        </button>

        <div style={{ height: 16 }} />
      </div>
    </div>
  );
}
