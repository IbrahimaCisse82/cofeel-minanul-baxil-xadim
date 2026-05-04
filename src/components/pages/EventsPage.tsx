import { useState, useMemo } from "react";
import { Av, Pb } from "@/components/ui-cofeel";
import { useCreateEvent } from "@/hooks/useCofeelData";
import { useAuth } from "@/hooks/useAuth";
import { hasPermission } from "@/types/permissions";
import {
  fmt, pct, today, isAdmin,
  ROLE_LABELS, ROLE_COLORS,
  type ProfileWithRole, type EventWithObjectives, type Contribution,
} from "@/types/cofeel";

interface Props {
  user: ProfileWithRole;
  events: EventWithObjectives[];
  contributions: Contribution[];
  profiles: ProfileWithRole[];
  setSheet: (s: any) => void;
  onStatusChange: (id: string, status: "active" | "closed") => void;
  onForceClose: (eventId: string) => void;
}

function CreateEventForm({ profiles, onSubmit }: { profiles: ProfileWithRole[]; onSubmit: (data: any) => void }) {
  const [f, setF] = useState({ title: "", description: "", startDate: today(), endDate: "", managerId: "", collectorId: "", supervisorId: "" });
  const s = (k: string, v: string) => setF((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = () => {
    if (!f.title || !f.endDate || !f.managerId || !f.collectorId || !f.supervisorId) {
      alert("Remplissez tous les champs obligatoires");
      return;
    }
    onSubmit({
      title: f.title, description: f.description, start_date: f.startDate,
      end_date: f.endDate, manager_id: f.managerId, collector_id: f.collectorId,
      supervisor_id: f.supervisorId,
    });
  };

  return (
    <>
      <div className="fg"><label className="fl">Titre *</label><input className="fi" value={f.title} onChange={(e) => s("title", e.target.value)} placeholder="Ex: Collecte Ramadan 2025" /></div>
      <div className="fg"><label className="fl">Description</label><textarea className="fi" rows={2} value={f.description} onChange={(e) => s("description", e.target.value)} /></div>
      <div className="frow">
        <div className="fg"><label className="fl">Début *</label><input type="date" className="fi" value={f.startDate} onChange={(e) => s("startDate", e.target.value)} /></div>
        <div className="fg"><label className="fl">Fin *</label><input type="date" className="fi" value={f.endDate} onChange={(e) => s("endDate", e.target.value)} /></div>
      </div>
      {[["managerId", "Gérant"], ["collectorId", "Collecteur"], ["supervisorId", "Superviseur"]].map(([k, lbl]) => (
        <div key={k} className="fg"><label className="fl">{lbl} *</label>
          <select className="fi" value={(f as any)[k]} onChange={(e) => s(k, e.target.value)}>
            <option value="">— Choisir —</option>
            {profiles.map((u) => <option key={u.id} value={u.id}>{u.name} · {ROLE_LABELS[u.role]}</option>)}
          </select>
        </div>
      ))}
      <button className="btn bg" onClick={handleSubmit}>Créer l'Événement</button>
    </>
  );
}

export default function EventsPage({ user, events, contributions, profiles, setSheet, onStatusChange, onForceClose }: Props) {
  const { isDemo } = useAuth();
  const admin = isAdmin(user.role);
  const canForce = hasPermission(user.role, "forceCloseEvent");
  const [showCreate, setShowCreate] = useState(false);
  const [confirmForceClose, setConfirmForceClose] = useState<string | null>(null);
  const createEvent = useCreateEvent();

  const todayStr = today();

  return (
    <div className="screen">
      <div className="pg">
        {admin && <button className="btn bg" style={{ marginBottom: 14 }} onClick={() => setShowCreate(true)}>＋ Créer un Événement</button>}
        {events.map((ev) => {
          const mgr = profiles.find((u) => u.id === ev.manager_id);
          const col = profiles.find((u) => u.id === ev.collector_id);
          const sup = profiles.find((u) => u.id === ev.supervisor_id);
          const tt = ev.event_objectives?.reduce((s, o) => s + o.target_amount, 0) || 0;
          const p = pct(ev.total_collected, tt);

          // Check for deactivated collector/supervisor
          const colProfile = col ? profiles.find((pr) => pr.id === col.id) : null;
          const supProfile = sup ? profiles.find((pr) => pr.id === sup.id) : null;
          const collectorInactive = colProfile && !colProfile.active && ev.status === "active";
          const supervisorInactive = supProfile && !supProfile.active && ev.status === "active";
          const hasInactiveAssignee = collectorInactive || supervisorInactive;

          // Check for past end date with pending contributions
          const isPastEndDate = ev.status === "active" && ev.end_date < todayStr;
          const pendingContribs = contributions.filter(
            (c) => c.event_id === ev.id && !c.supervisor_ok && c.status !== "rejected" && c.status !== "permanently_rejected" && c.status !== "expired"
          );
          const hasPendingPastDate = isPastEndDate && pendingContribs.length > 0;

          return (
            <div key={ev.id} className="ec su">
              <div className="ech">
                {/* Deactivated collector warning */}
                {hasInactiveAssignee && (
                  <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: "6px 10px", marginBottom: 8, fontSize: 11, color: "#EF4444", fontWeight: 600 }}>
                    ⚠️ {collectorInactive ? "Collecteur" : "Superviseur"} inactif — validation suspendue
                  </div>
                )}

                {/* Past end date with pending contributions */}
                {hasPendingPastDate && (
                  <div style={{ background: "rgba(251,146,60,0.1)", border: "1px solid rgba(251,146,60,0.3)", borderRadius: 8, padding: "6px 10px", marginBottom: 8, fontSize: 11, color: "#FB923C", fontWeight: 600 }}>
                    📅 Date dépassée — {pendingContribs.length} contribution{pendingContribs.length > 1 ? "s" : ""} en attente de validation
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div><div className="etit">{ev.title}</div><div className="edat">📅 {ev.start_date} → {ev.end_date}</div></div>
                  <span className={`chip ${ev.status === "active" ? "cg" : "cm"}`}>{ev.status === "active" ? "Actif" : "Clôturé"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", margin: "9px 0 5px" }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color: "var(--goldL)" }}>{fmt(ev.total_collected)}</span>
                  <span style={{ fontSize: 11, color: "var(--muted)", alignSelf: "flex-end" }}>/ {fmt(tt)}</span>
                </div>
                <Pb val={p} h={6} color="linear-gradient(90deg,var(--green),#4ADE80)" />
                <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 3, marginBottom: 10 }}>{p}% · {ev.event_objectives?.length || 0} objectifs</div>

                {ev.event_objectives?.map((obj) => (
                  <div key={obj.id} style={{ marginBottom: 7 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                      <span style={{ color: "var(--sub)" }}>{obj.title}</span>
                      <span style={{ color: "var(--gold)", fontWeight: 700 }}>{fmt(obj.collected)} / {fmt(obj.target_amount)}</span>
                    </div>
                    <Pb val={pct(obj.collected, obj.target_amount)} h={4} />
                  </div>
                ))}

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                  {[["Gérant", mgr], ["Collecteur", col], ["Superviseur", sup]].map(([lbl, u]) => u && (
                    <div key={lbl as string} style={{ display: "flex", alignItems: "center", gap: 5, background: "var(--s1)", border: "1px solid var(--bd)", borderRadius: 8, padding: "3px 8px" }}>
                      <span style={{ fontSize: 9, color: "var(--muted)" }}>{lbl as string}</span>
                      <Av init={(u as ProfileWithRole).avatar} color={ROLE_COLORS[(u as ProfileWithRole).role]} size={18} />
                      <span style={{ fontSize: 11, fontWeight: 600 }}>{(u as ProfileWithRole).name.split(" ")[0]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ecb" style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {ev.status === "active" && !hasInactiveAssignee && <button className="btn bg" style={{ padding: 11 }} onClick={() => setSheet({ type: "contribute", event: ev })}>💰 Contribuer</button>}
                {ev.status === "active" && hasInactiveAssignee && (
                  <button className="btn bg" style={{ padding: 11, opacity: 0.5 }} disabled>💰 Contribuer (suspendu)</button>
                )}
                {admin && (
                  <div style={{ display: "flex", gap: 7 }}>
                    <button className="btn bb sm" style={{ flex: 1 }} onClick={() => setSheet({ type: "objectives", event: ev })}>🎯 Objectifs</button>
                    {ev.status === "active"
                      ? hasPendingPastDate && canForce
                        ? <button className="btn br sm" style={{ flex: 1 }} onClick={() => setConfirmForceClose(ev.id)}>⚡ Forcer Clôture</button>
                        : <button className="btn br sm" style={{ flex: 1 }} onClick={() => onStatusChange(ev.id, "closed")}>Clôturer</button>
                      : <button className="btn bgr sm" style={{ flex: 1 }} onClick={() => onStatusChange(ev.id, "active")}>Rouvrir</button>
                    }
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {events.length === 0 && <div className="card cp2"><div className="empty"><div className="empty-ic">🎯</div><div className="empty-t">Aucun événement</div></div></div>}
        <div style={{ height: 16 }} />
      </div>

      {/* Force Close Confirmation */}
      {confirmForceClose && (
        <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && setConfirmForceClose(null)} role="dialog" aria-label="Confirmer la clôture forcée">
          <div className="sh" style={{ maxWidth: 380 }}>
            <div className="shp" />
            <div style={{ padding: "20px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>⚡</div>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Forcer la Clôture</div>
              <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 16 }}>
                Les contributions en attente de validation seront marquées comme <strong>expirées</strong>. Cette action est irréversible.
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn bo" style={{ flex: 1 }} onClick={() => setConfirmForceClose(null)}>Annuler</button>
                <button className="btn br" style={{ flex: 1 }} onClick={() => { onForceClose(confirmForceClose); setConfirmForceClose(null); }}>Forcer la Clôture</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && setShowCreate(false)}>
          <div className="sh">
            <div className="shp" />
            <div className="shh"><span className="sht">Créer un Événement</span><button className="shx" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="shb">
              <CreateEventForm profiles={profiles} onSubmit={(data) => {
                if (isDemo) { alert("Mode démo : création désactivée"); return; }
                createEvent.mutate({ ...data, created_by: user.user_id });
                setShowCreate(false);
              }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
