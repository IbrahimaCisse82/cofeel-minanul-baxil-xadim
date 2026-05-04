import { useState, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Av, RoleBadge } from "@/components/ui-cofeel";
import {
  isAdmin, relTime, ROLE_LABELS, ROLE_COLORS,
  type ProfileWithRole, type Group, type AppRole,
  type Notification as NotifType,
} from "@/types/cofeel";

const INVITE_COUNTRIES = [
  { flag: "🇸🇳", code: "+221", placeholder: "77 123 45 67" },
  { flag: "🇫🇷", code: "+33", placeholder: "6 12 34 56 78" },
] as const;

interface Props {
  user: ProfileWithRole;
  notifications: NotifType[];
  profiles: ProfileWithRole[];
  groups: Group[];
  invitations: any[];
  onMarkRead: (ids: string[]) => void;
  onSignOut: () => void;
  onCreateInvitation: (inv: any) => Promise<any> | void;
  onOpenMembers: () => void;
  onOpenGroups: () => void;
  onOpenAudit: () => void;
  onOpenSettings: () => void;
}

export default function MorePage({
  user, notifications, profiles, groups, invitations,
  onMarkRead, onSignOut, onCreateInvitation, onOpenMembers, onOpenGroups,
  onOpenAudit, onOpenSettings,
}: Props) {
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

  const sendSms = useCallback(async (phone: string, link: string, name?: string) => {
    setSendingSms(phone);
    try {
      const res = await supabase.functions.invoke("send-invitation-sms", {
        body: { phone, inviteLink: link, name },
      });
      if (res.error) throw res.error;
      setSmsSent(phone);
      setTimeout(() => setSmsSent(""), 3000);
    } catch (e) {
      console.error("SMS send error:", e);
    }
    setSendingSms("");
  }, []);

  const openWhatsApp = useCallback((phone: string, link: string, name?: string) => {
    const greeting = name ? `Salam ${name} !` : "Salam !";
    const text = `${greeting}\nVous êtes invité(e) à rejoindre Cofeel. Cliquez sur ce lien pour vous inscrire :\n${link}`;
    const url = `https://wa.me/${phone.replace("+", "")}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const resetForm = useCallback(() => {
    setInvName("");
    setInvPhone("");
    setShowInvite(false);
    setCreating(false);
  }, []);

  const handleCreateInvite = useCallback(async () => {
    const fullPhone = getFullPhone();
    if (!fullPhone) return;
    setCreating(true);
    try {
      const result = await onCreateInvitation({
        role: invRole, group_id: invGroupId || undefined,
        created_by: user.user_id, name: invName || undefined, phone: fullPhone,
      });
      if (result?.token) {
        const link = getInviteLink(result.token);
        await sendSms(fullPhone, link, invName);
      }
    } catch (e) {
      console.error("Invitation error:", e);
    }
    resetForm();
  }, [getFullPhone, onCreateInvitation, invRole, invGroupId, user.user_id, invName, getInviteLink, sendSms, resetForm]);

  const handleCreateAndWhatsApp = useCallback(async () => {
    const fullPhone = getFullPhone();
    if (!fullPhone) return;
    setCreating(true);
    try {
      const result = await onCreateInvitation({
        role: invRole, group_id: invGroupId || undefined,
        created_by: user.user_id, name: invName || undefined, phone: fullPhone,
      });
      if (result?.token) {
        openWhatsApp(fullPhone, getInviteLink(result.token), invName);
      }
    } catch (e) {
      console.error("Invitation error:", e);
    }
    resetForm();
  }, [getFullPhone, onCreateInvitation, invRole, invGroupId, user.user_id, invName, getInviteLink, openWhatsApp, resetForm]);

  const copyLink = useCallback((token: string) => {
    navigator.clipboard.writeText(getInviteLink(token));
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(""), 2000);
  }, [getInviteLink]);

  return (
    <div className="screen">
      <div className="pg">
        <div className="card cp2" style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 12 }}>
          <Av init={user.avatar} color={ROLE_COLORS[user.role]} size={52} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{user.name}</div>
            <div style={{ marginTop: 3 }}><RoleBadge role={user.role} /></div>
            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>{user.email} · {user.phone}</div>
          </div>
        </div>

        <button className="btn br" style={{ marginBottom: 14 }} onClick={onSignOut}>🚪 Se Déconnecter</button>

        {admin && (
          <>
            <button className="btn bg" style={{ marginBottom: 8, width: "100%" }} onClick={onOpenMembers}>👥 Gérer les Membres</button>
            <button className="btn bg" style={{ marginBottom: 8, width: "100%" }} onClick={onOpenGroups}>🏘️ Gérer les Groupes</button>
            <button className="btn bg" style={{ marginBottom: 8, width: "100%" }} onClick={onOpenAudit}>📋 Journal d'Audit</button>
            <button className="btn bg" style={{ marginBottom: 14, width: "100%" }} onClick={onOpenSettings}>⚙️ Paramètres</button>
          </>
        )}

        {canInvite && (
          <>
            <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 8, marginTop: 8 }}>📨 Invitations</div>
            {!showInvite ? (
              <button className="btn bg" style={{ marginBottom: 10, width: "100%" }} onClick={() => setShowInvite(true)}>+ Inviter un Membre</button>
            ) : (
              <div className="card cp2" style={{ marginBottom: 10 }}>
                <div className="fg">
                  <label className="fl">Nom (optionnel)</label>
                  <input className="fi" value={invName} onChange={(e) => setInvName(e.target.value)} placeholder="Nom du futur membre" />
                </div>
                <div className="fg">
                  <label className="fl">Numéro de Téléphone *</label>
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
                      className="fi"
                      type="tel"
                      value={invPhone}
                      onChange={(e) => setInvPhone(e.target.value)}
                      placeholder={INVITE_COUNTRIES[invCountryIdx].placeholder}
                      inputMode="numeric"
                      style={{ borderRadius: "0 8px 8px 0", borderLeft: "none" }}
                    />
                  </div>
                </div>
                {admin && (
                  <div className="fg">
                    <label className="fl">Rôle</label>
                    <select className="fi" value={invRole} onChange={(e) => setInvRole(e.target.value as AppRole)}>
                      {(Object.keys(ROLE_LABELS) as AppRole[]).map((r) => (
                        <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="fg">
                  <label className="fl">Groupe</label>
                  <select className="fi" value={invGroupId} onChange={(e) => setInvGroupId(e.target.value)}>
                    <option value="">— Aucun —</option>
                    {(admin ? groups : leaderGroups).map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn bg sm" style={{ flex: 1, minWidth: 120 }} disabled={!invPhone.trim() || creating} onClick={handleCreateInvite}>
                    {creating ? "Envoi..." : "📱 Envoyer par SMS"}
                  </button>
                  <button
                    className="btn sm"
                    style={{ flex: 1, minWidth: 120, background: "#25D366", color: "#fff", border: "none", fontWeight: 700, borderRadius: 10, cursor: "pointer" }}
                    disabled={!invPhone.trim() || creating}
                    onClick={handleCreateAndWhatsApp}
                  >
                    {creating ? "Envoi..." : "💬 Envoyer par WhatsApp"}
                  </button>
                </div>
                <button className="btn bo sm" style={{ marginTop: 8, width: "100%" }} onClick={() => setShowInvite(false)}>Annuler</button>
              </div>
            )}

            {invitations.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                {invitations.slice(0, 10).map((inv: any) => (
                  <div key={inv.id} className="card cp2" style={{ marginBottom: 6, padding: "10px 12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>
                          {inv.name || "Sans nom"}{" "}
                          <span style={{ fontSize: 10, color: inv.used ? "var(--green)" : "var(--gold)", fontWeight: 600 }}>
                            {inv.used ? "✅ Utilisée" : "⏳ En attente"}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--muted)" }}>
                          {inv.phone && <span>{inv.phone} · </span>}
                          {ROLE_LABELS[inv.role as AppRole] || inv.role} · {relTime(inv.created_at)}
                        </div>
                      </div>
                    </div>
                    {!inv.used && (
                      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                        <button
                          className="btn bo xs"
                          style={{ fontSize: 10 }}
                          disabled={sendingSmS === inv.token}
                          onClick={() => inv.phone && sendSms(inv.phone, getInviteLink(inv.token), inv.name)}
                        >
                          {sendingSmS === inv.token ? "⏳" : smsSent === inv.phone ? "✓ Envoyé" : "📱 SMS"}
                        </button>
                        <button
                          className="btn xs"
                          style={{ fontSize: 10, background: "#25D366", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, padding: "4px 10px" }}
                          onClick={() => inv.phone && openWhatsApp(inv.phone, getInviteLink(inv.token), inv.name)}
                        >
                          💬 WhatsApp
                        </button>
                        <button
                          className="btn bo xs"
                          style={{ fontSize: 10 }}
                          onClick={() => copyLink(inv.token)}
                        >
                          {copiedToken === inv.token ? "✓ Copié!" : "📋 Copier"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 8 }}>🔔 Notifications</div>

        {unread.length > 0 && (
          <button className="btn bo" style={{ padding: "9px", marginBottom: 10 }} onClick={() => onMarkRead(unread.map((n) => n.id))}>
            Tout marquer comme lu ({unread.length})
          </button>
        )}

        {myN.length === 0
          ? <div className="card cp2"><div className="empty"><div className="empty-ic">🔔</div><div className="empty-t">Aucune notification</div></div></div>
          : myN.map((n) => (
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
        }
        <div style={{ height: 16 }} />
      </div>
    </div>
  );
}
