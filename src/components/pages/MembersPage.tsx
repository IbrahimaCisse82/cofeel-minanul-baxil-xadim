import { toast } from "sonner";
import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Av, RoleBadge, Toggle } from "@/components/ui-cofeel";
import { useUpdateProfile, useUpdateUserRole } from "@/hooks/useCofeelData";
import { useAuth } from "@/hooks/useAuth";
import { useAuditLog } from "@/hooks/useAuditLog";
import {
  ROLE_LABELS, ROLE_COLORS,
  type ProfileWithRole, type Group, type AppRole,
} from "@/types/cofeel";

interface Props {
  user: ProfileWithRole;
  profiles: ProfileWithRole[];
  groups: Group[];
  onBack: () => void;
}

export default function MembersPage({ user, profiles, groups, onBack }: Props) {
  const { t } = useTranslation();
  const { isDemo } = useAuth();
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<AppRole>("taloube");
  const updateProfile = useUpdateProfile();
  const updateRole = useUpdateUserRole();
  const auditLog = useAuditLog();

  const filtered = profiles.filter((p) => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.phone || "").includes(search);
    const matchRole = !filterRole || p.role === filterRole;
    return matchSearch && matchRole;
  });

  const handleToggleActive = useCallback((p: ProfileWithRole) => {
    if (isDemo) { toast.error(t("members.demoDisabled")); return; }
    updateProfile.mutate({ id: p.id, active: !p.active });
    auditLog({ action: p.active ? "member.deactivate" : "member.activate", entity_type: "profile", entity_id: p.id, metadata: { name: p.name } });
  }, [updateProfile, isDemo, auditLog, t]);

  const handleRoleChange = useCallback((p: ProfileWithRole) => {
    if (isDemo) { toast.error(t("members.demoDisabled")); return; }
    updateRole.mutate({ userId: p.user_id, role: editRole });
    auditLog({ action: "member.role_change", entity_type: "user_role", entity_id: p.id, metadata: { name: p.name, from: p.role, to: editRole } });
    setEditingId(null);
  }, [updateRole, editRole, isDemo, auditLog, t]);

  return (
    <div className="screen">
      <div className="pg">
        <button className="btn bo sm" style={{ marginBottom: 12 }} onClick={onBack}>← {t("common.back")}</button>
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>{t("members.title")}</div>

        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input className="fi" style={{ flex: 1 }} placeholder={t("members.searchPlaceholder")} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="fi" style={{ width: 140 }} value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
            <option value="">{t("members.allRoles")}</option>
            {(Object.keys(ROLE_LABELS) as AppRole[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
        </div>

        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>{t("members.count", { count: filtered.length })}</div>

        {filtered.map((p) => {
          const group = groups.find((g) => g.id === p.group_id);
          const isEditing = editingId === p.id;
          const isSelf = p.user_id === user.user_id;

          return (
            <div key={p.id} className="card cp2" style={{ marginBottom: 8, padding: "10px 12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Av init={p.avatar} color={ROLE_COLORS[p.role]} size={38} style={{ opacity: p.active ? 1 : 0.4 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13, opacity: p.active ? 1 : 0.5 }}>
                    {p.name}
                    {!p.active && <span style={{ fontSize: 10, color: "#EF4444", marginLeft: 6 }}>{t("members.deactivated")}</span>}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>
                    {p.phone || p.email || "—"}{group ? ` · ${group.name}` : ""}
                  </div>
                  <div style={{ marginTop: 3 }}><RoleBadge role={p.role} /></div>
                </div>
                {!isSelf && (
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <button className="btn bo xs" style={{ fontSize: 11 }} onClick={() => {
                      if (isEditing) setEditingId(null);
                      else { setEditRole(p.role); setEditingId(p.id); }
                    }}>
                      {isEditing ? "✕" : "✏️"}
                    </button>
                    <Toggle on={p.active} onToggle={() => handleToggleActive(p)} />
                  </div>
                )}
              </div>
              {isEditing && (
                <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
                  <select className="fi" style={{ flex: 1, fontSize: 12 }} value={editRole} onChange={(e) => setEditRole(e.target.value as AppRole)}>
                    {(Object.keys(ROLE_LABELS) as AppRole[]).map((r) => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                  <button className="btn bg xs" style={{ fontSize: 11 }} onClick={() => handleRoleChange(p)}>{t("members.validate")}</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
