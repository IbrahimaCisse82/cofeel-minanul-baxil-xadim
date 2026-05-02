import { useState } from "react";
import { useCreateGroup } from "@/hooks/useCofeelData";
import { useAuth } from "@/hooks/useAuth";
import { ROLE_LABELS, ROLE_COLORS, type ProfileWithRole, type Group } from "@/types/cofeel";
import "./cofeel.css";

interface Props {
  groups: Group[];
  profiles: ProfileWithRole[];
  onBack: () => void;
}

export default function GroupsManager({ groups, profiles, onBack }: Props) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"groupe" | "daara">("groupe");
  const [description, setDescription] = useState("");
  const [leaderId, setLeaderId] = useState("");
  const createGroup = useCreateGroup();

  const { isDemo } = useAuth();

  const handleCreate = () => {
    if (isDemo) { alert("Mode démo : création désactivée"); return; }
    if (!name.trim()) { alert("Le nom est obligatoire"); return; }
    createGroup.mutate(
      { name, type, description: description || undefined, leader_id: leaderId || undefined },
      { onSuccess: () => { setShowCreate(false); setName(""); setDescription(""); setLeaderId(""); } }
    );
  };

  return (
    <div className="screen">
      <div className="pg">
        <button className="btn bo sm" style={{ marginBottom: 12 }} onClick={onBack}>← Retour</button>
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>🏘️ Gestion des Groupes</div>

        <button className="btn bg" style={{ marginBottom: 14, width: "100%" }} onClick={() => setShowCreate(!showCreate)}>
          {showCreate ? "Annuler" : "＋ Créer un Groupe"}
        </button>

        {showCreate && (
          <div className="card cp2" style={{ marginBottom: 14, padding: 14 }}>
            <div className="fg">
              <label className="fl">Nom *</label>
              <input className="fi" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom du groupe" />
            </div>
            <div className="fg">
              <label className="fl">Type</label>
              <div className="mpills">
                {(["groupe", "daara"] as const).map((t) => (
                  <span key={t} className={`mpill${type === t ? " sel" : ""}`} onClick={() => setType(t)}>
                    {t === "groupe" ? "🏘️ Groupe" : "📖 Daara"}
                  </span>
                ))}
              </div>
            </div>
            <div className="fg">
              <label className="fl">Description</label>
              <textarea className="fi" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description optionnelle..." />
            </div>
            <div className="fg">
              <label className="fl">Chef de Groupe</label>
              <select className="fi" value={leaderId} onChange={(e) => setLeaderId(e.target.value)}>
                <option value="">— Aucun —</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} · {ROLE_LABELS[p.role]}</option>
                ))}
              </select>
            </div>
            <button className="btn bg" onClick={handleCreate} disabled={createGroup.isPending}>
              {createGroup.isPending ? "Création..." : "Créer le Groupe"}
            </button>
          </div>
        )}

        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>{groups.length} groupe(s)</div>

        {groups.length === 0 ? (
          <div className="card cp2">
            <div className="empty"><div className="empty-ic">🏘️</div><div className="empty-t">Aucun groupe</div></div>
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
                  {g.type === "daara" ? "Daara" : "Groupe"}
                </span>
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 8, fontSize: 11, color: "var(--muted)" }}>
                <span>👥 {members.length} membre(s)</span>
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
