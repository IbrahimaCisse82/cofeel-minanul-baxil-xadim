import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCreateGroup } from "@/hooks/useCofeelData";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_LABELS, type ProfileWithRole, type Group } from "@/types/cofeel";
import "./cofeel.css";

interface Props {
  groups: Group[];
  profiles: ProfileWithRole[];
  onBack: () => void;
}

export default function GroupsManager({ groups, profiles, onBack }: Props) {
  const { t } = useTranslation();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"groupe" | "daara">("groupe");
  const [description, setDescription] = useState("");
  const [leaderId, setLeaderId] = useState("");
  const createGroup = useCreateGroup();

  const { isDemo } = useAuth();

  const handleCreate = () => {
    if (isDemo) { alert(t("groups.demoDisabled")); return; }
    if (!name.trim()) { alert(t("groups.nameRequired")); return; }
    createGroup.mutate(
      { name, type, description: description || undefined, leader_id: leaderId || undefined },
      { onSuccess: () => { setShowCreate(false); setName(""); setDescription(""); setLeaderId(""); } }
    );
  };

  return (
    <div className="screen">
      <div className="pg">
        <button className="btn bo sm" style={{ marginBottom: 12 }} onClick={onBack}>{t("profile.back")}</button>
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>{t("groups.title")}</div>

        <button className="btn bg" style={{ marginBottom: 14, width: "100%" }} onClick={() => setShowCreate(!showCreate)}>
          {showCreate ? t("groups.cancel") : t("groups.create")}
        </button>

        {showCreate && (
          <div className="card cp2" style={{ marginBottom: 14, padding: 14 }}>
            <div className="fg">
              <label className="fl">{t("groups.name")}</label>
              <input className="fi" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("groups.namePh")} />
            </div>
            <div className="fg">
              <label className="fl">{t("groups.type")}</label>
              <div className="mpills">
                {(["groupe", "daara"] as const).map((tp) => (
                  <span key={tp} className={`mpill${type === tp ? " sel" : ""}`} onClick={() => setType(tp)}>
                    {tp === "groupe" ? t("groups.groupe") : t("groups.daara")}
                  </span>
                ))}
              </div>
            </div>
            <div className="fg">
              <label className="fl">{t("groups.description")}</label>
              <textarea className="fi" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("groups.descriptionPh")} />
            </div>
            <div className="fg">
              <label className="fl">{t("groups.leader")}</label>
              <select className="fi" value={leaderId} onChange={(e) => setLeaderId(e.target.value)}>
                <option value="">{t("groups.none")}</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} · {ROLE_LABELS[p.role]}</option>
                ))}
              </select>
            </div>
            <button className="btn bg" onClick={handleCreate} disabled={createGroup.isPending}>
              {createGroup.isPending ? t("groups.creating") : t("groups.submit")}
            </button>
          </div>
        )}

        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>{t("groups.count", { count: groups.length })}</div>

        {groups.length === 0 ? (
          <div className="card cp2">
            <div className="empty"><div className="empty-ic">🏘️</div><div className="empty-t">{t("groups.empty")}</div></div>
          </div>
        ) : groups.map((g) => {
          const leader = profiles.find((p) => p.id === g.leader_id);
          const members = profiles.filter((p) => p.group_id === g.id || p.daara_id === g.id);
          return (
            <div key={g.id} className="card cp2" style={{ marginBottom: 8, padding: "12px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    {g.type === "daara" ? "📖" : "🏘️"} {g.name}
                  </div>
                  {g.description && <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{g.description}</div>}
                </div>
                <span className={`chip ${g.type === "daara" ? "cb" : "cg"}`}>
                  {g.type === "daara" ? "Daara" : t("groups.type") === "Type" && g.type === "groupe" ? t("groups.groupe").replace("🏘️ ", "") : "Daara"}
                </span>
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 8, fontSize: 11, color: "var(--muted)" }}>
                <span>{t("groups.members", { count: members.length })}</span>
                {leader && (
                  <span>👑 {leader.name}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
