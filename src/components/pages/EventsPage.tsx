import { useState } from "react";
import { Av, Pb } from "@/components/ui-cofeel";
import { useCreateEvent } from "@/hooks/useCofeelData";
import { useAuth } from "@/hooks/useAuth";
import {
  fmt, pct, today, isAdmin,
  ROLE_LABELS, ROLE_COLORS,
  type ProfileWithRole, type EventWithObjectives,
} from "@/types/cofeel";

interface Props {
  user: ProfileWithRole;
  events: EventWithObjectives[];
  profiles: ProfileWithRole[];
  setSheet: (s: any) => void;
  onStatusChange: (id: string, status: "active" | "closed") => void;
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

export default function EventsPage({ user, events, profiles, setSheet, onStatusChange }: Props) {
  const admin = isAdmin(user.role);
  const [showCreate, setShowCreate] = useState(false);
  const createEvent = useCreateEvent();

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
          return (
            <div key={ev.id} className="ec su">
              <div className="ech">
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
                {ev.status === "active" && <button className="btn bg" style={{ padding: 11 }} onClick={() => setSheet({ type: "contribute", event: ev })}>💰 Contribuer</button>}
                {admin && (
                  <div style={{ display: "flex", gap: 7 }}>
                    <button className="btn bb sm" style={{ flex: 1 }} onClick={() => setSheet({ type: "objectives", event: ev })}>🎯 Objectifs</button>
                    {ev.status === "active"
                      ? <button className="btn br sm" style={{ flex: 1 }} onClick={() => onStatusChange(ev.id, "closed")}>Clôturer</button>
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
      {showCreate && (
        <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && setShowCreate(false)}>
          <div className="sh">
            <div className="shp" />
            <div className="shh"><span className="sht">Créer un Événement</span><button className="shx" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="shb">
              <CreateEventForm profiles={profiles} onSubmit={(data) => {
                const { isDemo } = useAuth();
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
