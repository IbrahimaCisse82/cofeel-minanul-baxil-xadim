import { useState, useCallback, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import {
  useProfiles, useGroups, useEvents, useContributions,
  usePersonalObjectives, useNotifications, useCreateContribution,
  useCreateNotification, useUpdateContribution, useCreateEvent,
  useSaveObjectives, useCreatePersonalObjective, useDeletePersonalObjective,
  useMarkNotificationsRead, useCreateDailyValidation, useUpdateEvent,
  useCreateGroup, useInvitations, useCreateInvitation,
  useUpdateProfile, useUpdateUserRole,
} from "@/hooks/useCofeelData";
import {
  fmt, pct, today, nowT, isAdmin, canManage, canCollect, canSupervise,
  relTime, ROLE_LABELS, ROLE_COLORS, METHOD_LABELS, METHODS,
  type ProfileWithRole, type EventWithObjectives, type Contribution,
  type PersonalObjective, type Group, type Notification as NotifType,
  type AppRole, type PaymentMethod,
} from "@/types/cofeel";
import GroupsManager from "./GroupsManager";
import ReportsPage from "./ReportsPage";
import DailyValidationForm from "./DailyValidationForm";
import ProfilePage from "./ProfilePage";
import { ContributionEvolutionChart, PaymentMethodChart, GoalsProgressChart } from "./DashboardCharts";
import { useTheme, ThemeToggleButton } from "./ThemeToggle";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import "./cofeel.css";

// ══════════════════════════════════════════════════════════════════
// SMALL COMPONENTS
// ══════════════════════════════════════════════════════════════════

function Av({ init, color, size = 32, style }: { init?: string | null; color?: string; size?: number; style?: React.CSSProperties }) {
  return (
    <div className="av" style={{ width: size, height: size, fontSize: size * 0.34, background: (color || "#888") + "22", color: color || "#888", ...style }}>
      {init}
    </div>
  );
}

function Pb({ val, color, h = 5 }: { val: number; color?: string; h?: number }) {
  const c = color || "linear-gradient(90deg,var(--gold),var(--goldL))";
  return <div className="pb" style={{ height: h }}><div className="pb-f" style={{ width: `${Math.min(val, 100)}%`, background: c }} /></div>;
}

function RoleBadge({ role }: { role: AppRole }) {
  const c = ROLE_COLORS[role] || "#888";
  const label = ROLE_LABELS[role] || role;
  return <span style={{ fontSize: 10, background: c + "18", color: c, border: `1px solid ${c}28`, borderRadius: 10, padding: "2px 8px", fontWeight: 700, display: "inline-block" }}>{label}</span>;
}

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return <div className="tog" style={{ background: on ? "var(--green)" : "var(--bd)" }} onClick={onToggle}><div className="tog-t" style={{ left: on ? 22 : 2 }} /></div>;
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && onClose()}>
      <div className="sh">
        <div className="shp" />
        <div className="shh">
          <span className="sht">{title}</span>
          <button className="shx" onClick={onClose}>✕</button>
        </div>
        <div className="shb">{children}</div>
      </div>
    </div>
  );
}

function StepBar({ collectorOk, supervisorOk }: { collectorOk: boolean; supervisorOk: boolean }) {
  return (
    <div className="steps">
      <div className="sstep"><div className={`sdot ${collectorOk ? "sdone" : "sact"}`}>{collectorOk ? "✓" : "1"}</div><div className="sl">Collecteur</div></div>
      <div className={`sline${collectorOk ? " done" : ""}`} />
      <div className="sstep"><div className={`sdot ${supervisorOk ? "sdone" : collectorOk ? "sact" : "sidle"}`}>{supervisorOk ? "✓" : "2"}</div><div className="sl">Superviseur</div></div>
      <div className={`sline${supervisorOk ? " done" : ""}`} />
      <div className="sstep"><div className={`sdot ${supervisorOk ? "sdone" : "sidle"}`}>{supervisorOk ? "✓" : "3"}</div><div className="sl">Finalisé</div></div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// HOME
// ══════════════════════════════════════════════════════════════════

function Home({ user, profile, events, contributions, personalObjs, setSheet }: {
  user: ProfileWithRole; profile: ProfileWithRole;
  events: EventWithObjectives[]; contributions: Contribution[];
  personalObjs: PersonalObjective[]; setSheet: (s: any) => void;
}) {
  const myC = contributions.filter((c) => c.user_id === user.user_id);
  const myTotal = myC.reduce((s, c) => s + c.amount, 0);
  const activeEvts = events.filter((e) => e.status === "active");
  const allTotal = events.reduce((s, e) => s + (e.total_collected || 0), 0);
  const pendingCount = contributions.filter((c) => !c.supervisor_ok && c.status !== "rejected").length;
  const myPObjs = personalObjs.filter((p) => p.user_id === user.user_id);

  return (
    <div className="screen">
      <div className="pg">
        <div style={{ padding: "8px 0 14px" }}>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 2 }}>Assalamu Alaikum 👋</div>
          <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 5 }}>{user.name}</div>
          <RoleBadge role={user.role} />
        </div>

        <div className="sg">
          {[
            { ic: "💰", v: fmt(allTotal), l: "Total Collecté", bar: "linear-gradient(90deg,var(--gold),var(--goldL))", cls: "gold" },
            { ic: "🎯", v: String(activeEvts.length), l: "Évén. Actifs", bar: "linear-gradient(90deg,var(--green),#4ADE80)", cls: "green" },
            { ic: "💸", v: fmt(myTotal), l: "Mes Contributions", bar: "linear-gradient(90deg,var(--blue),#60A5FA)", cls: "blue" },
            { ic: "⏳", v: String(pendingCount), l: "À Valider", bar: "linear-gradient(90deg,var(--purple),#C4B5FD)", cls: "purple" },
          ].map((s, i) => (
            <div key={i} className={`st ${s.cls}`}>
              <div className="st-bar" style={{ background: s.bar }} />
              <span className="st-ic">{s.ic}</span>
              <div className="st-v">{s.v}</div>
              <div className="st-l">{s.l}</div>
            </div>
          ))}
        </div>

        {myPObjs.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div className="sech"><span className="sect">Mes Objectifs Personnels</span>
              <span className="seca" onClick={() => setSheet({ type: "personal_obj" })}>+ Ajouter</span>
            </div>
            {myPObjs.map((po) => {
              const ev = events.find((e) => e.id === po.event_id);
              const done = contributions.filter((c) => c.user_id === user.user_id && c.event_id === po.event_id && c.supervisor_ok).reduce((s, c) => s + c.amount, 0);
              const p = pct(done, po.target_amount);
              return (
                <div key={po.id} className="pob mine">
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <div><div style={{ fontWeight: 700, fontSize: 13 }}>{po.title}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{ev?.title}</div></div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 800, color: "var(--goldL)", fontSize: 14 }}>{fmt(done)}</div>
                      <div style={{ fontSize: 10, color: "var(--muted)" }}>/ {fmt(po.target_amount)}</div>
                    </div>
                  </div>
                  <Pb val={p} h={6} />
                  <div style={{ fontSize: 10, color: p >= 100 ? "var(--green)" : "var(--muted)", marginTop: 3 }}>{p >= 100 ? "✅ Objectif atteint!" : `${p}% atteint`}</div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ marginBottom: 14 }}>
          <div className="sech"><span className="sect">Événements Actifs</span></div>
          {activeEvts.length === 0
            ? <div className="card cp2"><div className="empty"><div className="empty-ic">🎯</div><div className="empty-t">Aucun événement actif</div></div></div>
            : activeEvts.map((ev) => {
              const tt = ev.event_objectives?.reduce((s, o) => s + o.target_amount, 0) || 0;
              const p = pct(ev.total_collected, tt);
              return (
                <div key={ev.id} className="ec su">
                  <div className="ech">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                      <div><div className="etit">{ev.title}</div><div className="edat">{ev.start_date} → {ev.end_date}</div></div>
                      <span className="chip cg">Actif</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ fontSize: 18, fontWeight: 800, color: "var(--goldL)" }}>{fmt(ev.total_collected)}</span>
                      <span style={{ fontSize: 11, color: "var(--muted)", alignSelf: "flex-end" }}>/ {fmt(tt)}</span>
                    </div>
                    <Pb val={p} h={6} color="linear-gradient(90deg,var(--green),#4ADE80)" />
                    <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 3 }}>{p}% atteint</div>
                  </div>
                  <div className="ecb">
                    <button className="btn bg" style={{ padding: 12 }} onClick={() => setSheet({ type: "contribute", event: ev })}>💰 Contribuer</button>
                  </div>
                </div>
              );
            })
          }
        </div>

        {/* DASHBOARD CHARTS */}
        <ContributionEvolutionChart contributions={contributions} />
        <PaymentMethodChart contributions={contributions} />
        <GoalsProgressChart events={events} personalObjs={personalObjs} contributions={contributions} userId={user.user_id} />

        <div style={{ marginBottom: 14 }}>
          <div className="sech"><span className="sect">Mes Contributions Récentes</span></div>
          <div className="card cp2">
            {myC.length === 0
              ? <div className="empty"><div className="empty-ic">💸</div><div className="empty-t">Aucune contribution</div></div>
              : myC.slice(0, 4).map((c) => {
                const ev = events.find((e) => e.id === c.event_id);
                return (
                  <div key={c.id} className="li">
                    <div style={{ width: 38, height: 38, borderRadius: 11, background: "var(--goldG)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>💰</div>
                    <div className="li-m">
                      <div className="li-t">{fmt(c.amount)} · {METHOD_LABELS[c.method]}</div>
                      <div className="li-s">{ev?.title} · {c.date}</div>
                    </div>
                    <span className={`chip ${c.supervisor_ok ? "cg" : c.collector_ok ? "cb" : "ca"}`}>{c.supervisor_ok ? "✓ Validé" : c.collector_ok ? "Superviseur…" : "En cours"}</span>
                  </div>
                );
              })
            }
          </div>
        </div>
        <div style={{ height: 16 }} />
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// EVENTS PAGE
// ══════════════════════════════════════════════════════════════════

function EventsPage({ user, events, profiles, setSheet, onStatusChange }: {
  user: ProfileWithRole; events: EventWithObjectives[]; profiles: ProfileWithRole[];
  setSheet: (s: any) => void; onStatusChange: (id: string, status: "active" | "closed") => void;
}) {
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
        <Sheet title="Créer un Événement" onClose={() => setShowCreate(false)}>
          <CreateEventForm profiles={profiles} onSubmit={(data) => {
            createEvent.mutate({ ...data, created_by: user.user_id });
            setShowCreate(false);
          }} />
        </Sheet>
      )}
    </div>
  );
}

function CreateEventForm({ profiles, onSubmit }: { profiles: ProfileWithRole[]; onSubmit: (data: any) => void }) {
  const [f, setF] = useState({ title: "", description: "", startDate: today(), endDate: "", managerId: "", collectorId: "", supervisorId: "" });
  const s = (k: string, v: string) => setF({ ...f, [k]: v });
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
      <button className="btn bg" onClick={() => {
        if (!f.title || !f.endDate || !f.managerId || !f.collectorId || !f.supervisorId) { alert("Remplissez tous les champs obligatoires"); return; }
        onSubmit({ title: f.title, description: f.description, start_date: f.startDate, end_date: f.endDate, manager_id: f.managerId, collector_id: f.collectorId, supervisor_id: f.supervisorId });
      }}>Créer l'Événement</button>
    </>
  );
}

// ══════════════════════════════════════════════════════════════════
// CONTRIBUTE SHEET
// ══════════════════════════════════════════════════════════════════

function ContributeSheet({ event: ev, userId, personalObjs, onClose, onSubmit }: {
  event: EventWithObjectives; userId: string; personalObjs: PersonalObjective[];
  onClose: () => void; onSubmit: (data: any) => void;
}) {
  const [f, setF] = useState({ objectiveId: ev.event_objectives?.[0]?.id || "", personalObjId: "", amount: "", method: "wave" as PaymentMethod, date: today(), time: nowT(), notes: "", screenshotName: "" });
  const s = (k: string, v: any) => setF({ ...f, [k]: v });
  const myPO = personalObjs.filter((p) => p.user_id === userId && p.event_id === ev.id);

  return (
    <Sheet title={`Contribuer — ${ev.title}`} onClose={onClose}>
      <div className="al al-i">📤 Effectuez d'abord votre envoi, puis enregistrez-le ici.</div>
      {ev.event_objectives && ev.event_objectives.length > 0 && (
        <div className="fg"><label className="fl">Objectif de l'Événement</label>
          <select className="fi" value={f.objectiveId} onChange={(e) => s("objectiveId", e.target.value)}>
            {ev.event_objectives.map((o) => <option key={o.id} value={o.id}>{o.title} ({fmt(o.target_amount)})</option>)}
          </select>
        </div>
      )}
      {myPO.length > 0 && (
        <div className="fg"><label className="fl">Mon Objectif Personnel</label>
          <select className="fi" value={f.personalObjId} onChange={(e) => s("personalObjId", e.target.value)}>
            <option value="">— Aucun —</option>
            {myPO.map((p) => <option key={p.id} value={p.id}>{p.title} · cible {fmt(p.target_amount)}</option>)}
          </select>
        </div>
      )}
      <div className="fg">
        <label className="fl">Montant (FCFA) *</label>
        <input type="number" className="fi fi-xl" placeholder="25 000" value={f.amount} onChange={(e) => s("amount", e.target.value)} />
      </div>
      <div className="fg">
        <label className="fl">Moyen d'Envoi *</label>
        <div className="mpills">
          {METHODS.map((m) => <span key={m} className={`mpill${f.method === m ? " sel" : ""}`} onClick={() => s("method", m)}>{METHOD_LABELS[m]}</span>)}
        </div>
      </div>
      <div className="frow">
        <div className="fg"><label className="fl">Date *</label><input type="date" className="fi" value={f.date} onChange={(e) => s("date", e.target.value)} /></div>
        <div className="fg"><label className="fl">Heure *</label><input type="time" className="fi" value={f.time} onChange={(e) => s("time", e.target.value)} /></div>
      </div>
      <div className="fg"><label className="fl">Notes</label><textarea className="fi" rows={2} value={f.notes} onChange={(e) => s("notes", e.target.value)} placeholder="Informations supplémentaires..." /></div>
      <button className="btn bg" onClick={() => {
        if (!f.amount || !f.time) { alert("Montant et heure sont obligatoires"); return; }
        onSubmit({
          event_id: ev.id,
          objective_id: f.objectiveId || undefined,
          personal_obj_id: f.personalObjId || undefined,
          user_id: userId,
          amount: +f.amount,
          method: f.method,
          date: f.date,
          time: f.time,
          notes: f.notes || undefined,
          screenshot_name: f.screenshotName || undefined,
        });
      }}>✅ Soumettre la Contribution</button>
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════
// OBJECTIVES SHEET
// ══════════════════════════════════════════════════════════════════

function ObjectivesSheet({ event: ev, onClose, onSave }: {
  event: EventWithObjectives; onClose: () => void;
  onSave: (objs: { title: string; target_amount: number; collected?: number }[]) => void;
}) {
  const [objs, setObjs] = useState(ev.event_objectives?.map((o) => ({ ...o })) || []);
  const add = () => setObjs([...objs, { id: crypto.randomUUID(), title: "", target_amount: 0, collected: 0, event_id: ev.id, created_at: "", updated_at: "" }]);
  const upd = (id: string, k: string, v: any) => setObjs(objs.map((o) => o.id === id ? { ...o, [k]: v } : o));
  const del = (id: string) => setObjs(objs.filter((o) => o.id !== id));
  return (
    <Sheet title={`Objectifs — ${ev.title}`} onClose={onClose}>
      {objs.map((obj) => (
        <div key={obj.id} style={{ background: "var(--s2)", borderRadius: 12, border: "1px solid var(--bd)", padding: "11px 13px", marginBottom: 9 }}>
          <div className="fg" style={{ marginBottom: 8 }}><label className="fl">Titre</label>
            <input className="fi" value={obj.title} onChange={(e) => upd(obj.id, "title", e.target.value)} /></div>
          <div className="fg" style={{ marginBottom: 8 }}><label className="fl">Montant Cible</label>
            <input type="number" className="fi" value={obj.target_amount} onChange={(e) => upd(obj.id, "target_amount", +e.target.value)} /></div>
          <button className="btn br xs" onClick={() => del(obj.id)}>✕ Supprimer</button>
        </div>
      ))}
      <button className="btn bo" style={{ marginBottom: 10 }} onClick={add}>＋ Ajouter un Objectif</button>
      <button className="btn bg" onClick={() => onSave(objs.map((o) => ({ title: o.title, target_amount: o.target_amount, collected: o.collected })))}>Sauvegarder</button>
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════
// PERSONAL OBJECTIVES SHEET
// ══════════════════════════════════════════════════════════════════

function PersonalObjSheet({ userId, events, personalObjs, onClose, onCreate, onDelete }: {
  userId: string; events: EventWithObjectives[]; personalObjs: PersonalObjective[];
  onClose: () => void; onCreate: (o: any) => void; onDelete: (id: string) => void;
}) {
  const activeEvts = events.filter((e) => e.status === "active");
  const [f, setF] = useState({ eventId: activeEvts[0]?.id || "", title: "", targetAmount: "", note: "" });
  const s = (k: string, v: string) => setF({ ...f, [k]: v });
  const mine = personalObjs.filter((p) => p.user_id === userId);
  return (
    <Sheet title="Mes Objectifs Personnels" onClose={onClose}>
      {mine.map((po) => {
        const ev = events.find((e) => e.id === po.event_id);
        return (
          <div key={po.id} className="pob mine">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{po.title}</div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{ev?.title} · Cible: {fmt(po.target_amount)}</div>
              </div>
              <button className="btn br xs" onClick={() => onDelete(po.id)}>✕</button>
            </div>
          </div>
        );
      })}
      <div className="dvd" />
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>＋ Ajouter un Objectif</div>
      <div className="fg"><label className="fl">Événement *</label>
        <select className="fi" value={f.eventId} onChange={(e) => s("eventId", e.target.value)}>
          {activeEvts.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
        </select>
      </div>
      <div className="fg"><label className="fl">Titre *</label>
        <input className="fi" value={f.title} onChange={(e) => s("title", e.target.value)} placeholder="Ex: Mon engagement Ramadan" />
      </div>
      <div className="fg"><label className="fl">Montant Cible (FCFA) *</label>
        <input type="number" className="fi" value={f.targetAmount} onChange={(e) => s("targetAmount", e.target.value)} />
      </div>
      <div className="fg"><label className="fl">Note</label>
        <textarea className="fi" rows={2} value={f.note} onChange={(e) => s("note", e.target.value)} />
      </div>
      <button className="btn bg" onClick={() => {
        if (!f.title || !f.targetAmount || !f.eventId) { alert("Remplissez les champs"); return; }
        onCreate({ user_id: userId, event_id: f.eventId, title: f.title, target_amount: +f.targetAmount, note: f.note || undefined });
        setF({ eventId: activeEvts[0]?.id || "", title: "", targetAmount: "", note: "" });
      }}>Ajouter cet Objectif</button>
    </Sheet>
  );
}

// ══════════════════════════════════════════════════════════════════
// VALIDATION PAGE
// ══════════════════════════════════════════════════════════════════

function ValidatePage({ user, contributions, events, profiles, onValidate, onReject }: {
  user: ProfileWithRole; contributions: Contribution[]; events: EventWithObjectives[];
  profiles: ProfileWithRole[]; onValidate: (id: string, type: "collector" | "supervisor") => void;
  onReject: (id: string) => void;
}) {
  const admin = isAdmin(user.role);
  const pending = contributions.filter((c) => {
    if (c.supervisor_ok || c.status === "rejected") return false;
    const ev = events.find((e) => e.id === c.event_id);
    if (!ev) return false;
    if (admin) return true;
    if (canCollect(user.id, ev) && !c.collector_ok) return true;
    if (canSupervise(user.id, ev) && c.collector_ok && !c.supervisor_ok) return true;
    return false;
  });

  return (
    <div className="screen" style={{ overflow: "hidden" }}>
      <div className="pg" style={{ overflow: "auto", height: "100%" }}>
        <DailyValidationForm user={user} events={events} contributions={contributions} />
        <div style={{ padding: "8px 0 14px" }}>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>Contributions à valider</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 2 }}>{pending.length} en attente</div>
        </div>
        {pending.length === 0
          ? <div className="card cp2"><div className="empty"><div className="empty-ic">✅</div><div className="empty-t">Tout est à jour!</div></div></div>
          : pending.map((c) => {
            const ev = events.find((e) => e.id === c.event_id);
            const contrib = profiles.find((u) => u.user_id === c.user_id);
            const myCanCollect = !c.collector_ok && ev && (canCollect(user.id, ev) || admin);
            const myCanSuper = c.collector_ok && !c.supervisor_ok && ev && (canSupervise(user.id, ev) || admin);
            return (
              <div key={c.id} className="cc su">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                  <div>
                    <div className="cam">{fmt(c.amount)}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{contrib?.name} · {METHOD_LABELS[c.method]}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>📅 {c.date} à {c.time}</div>
                  </div>
                  {contrib && <Av init={contrib.avatar} color={ROLE_COLORS[contrib.role]} size={44} />}
                </div>
                <StepBar collectorOk={c.collector_ok} supervisorOk={c.supervisor_ok} />
                <div style={{ display: "flex", gap: 7, marginTop: 8 }}>
                  {myCanCollect && <button className="btn bgr sm" style={{ flex: 1 }} onClick={() => onValidate(c.id, "collector")}>✅ Collecteur</button>}
                  {myCanSuper && <button className="btn bg sm" style={{ flex: 1 }} onClick={() => onValidate(c.id, "supervisor")}>✅ Superviseur</button>}
                  {(myCanCollect || myCanSuper) && <button className="btn br xs" onClick={() => onReject(c.id)}>✕</button>}
                </div>
              </div>
            );
          })
        }
        <div style={{ height: 16 }} />
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// MEMBERS MANAGEMENT (admin only)
// ══════════════════════════════════════════════════════════════════

function MembersPage({ user, profiles, groups, onBack }: {
  user: ProfileWithRole; profiles: ProfileWithRole[]; groups: Group[];
  onBack: () => void;
}) {
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<AppRole>("taloube");
  const updateProfile = useUpdateProfile();
  const updateRole = useUpdateUserRole();

  const filtered = profiles.filter((p) => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.phone || "").includes(search);
    const matchRole = !filterRole || p.role === filterRole;
    return matchSearch && matchRole;
  });

  const handleToggleActive = (p: ProfileWithRole) => {
    updateProfile.mutate({ id: p.id, active: !p.active });
  };

  const handleRoleChange = (p: ProfileWithRole) => {
    updateRole.mutate({ userId: p.user_id, role: editRole });
    setEditingId(null);
  };

  return (
    <div className="screen">
      <div className="pg">
        <button className="btn bo sm" style={{ marginBottom: 12 }} onClick={onBack}>← Retour</button>
        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 12 }}>👥 Gestion des Membres</div>

        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input className="fi" style={{ flex: 1 }} placeholder="🔍 Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="fi" style={{ width: 140 }} value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
            <option value="">Tous les rôles</option>
            {(Object.keys(ROLE_LABELS) as AppRole[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>
        </div>

        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>{filtered.length} membre(s)</div>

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
                    {!p.active && <span style={{ fontSize: 10, color: "#EF4444", marginLeft: 6 }}>Désactivé</span>}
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
                  <button className="btn bg xs" style={{ fontSize: 11 }} onClick={() => handleRoleChange(p)}>Valider</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// NOTIFICATIONS & INVITATIONS PAGE (More)
// ══════════════════════════════════════════════════════════════════

const INVITE_COUNTRIES = [
  { flag: "🇸🇳", code: "+221", placeholder: "77 123 45 67" },
  { flag: "🇫🇷", code: "+33", placeholder: "6 12 34 56 78" },
] as const;

function MorePage({ user, notifications, profiles, groups, invitations, onMarkRead, onSignOut, onCreateInvitation, onOpenMembers, onOpenGroups }: {
  user: ProfileWithRole; notifications: NotifType[]; profiles: ProfileWithRole[];
  groups: Group[]; invitations: any[];
  onMarkRead: (ids: string[]) => void; onSignOut: () => void;
  onCreateInvitation: (inv: any) => Promise<any> | void; onOpenMembers: () => void;
  onOpenGroups: () => void;
}) {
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

  const myN = notifications.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const unread = myN.filter((n) => !n.read);

  const admin = isAdmin(user.role);
  const leaderGroups = groups.filter((g) => {
    const leaderProfile = profiles.find((p) => p.id === g.leader_id);
    return leaderProfile?.user_id === user.user_id;
  });
  const canInvite = admin || leaderGroups.length > 0;

  const getFullPhone = () => {
    const digits = invPhone.replace(/\D/g, "");
    return digits ? INVITE_COUNTRIES[invCountryIdx].code + digits : "";
  };

  const handleCreateInvite = async () => {
    const fullPhone = getFullPhone();
    if (!fullPhone) return;
    setCreating(true);
    try {
      const result = await onCreateInvitation({
        role: invRole,
        group_id: invGroupId || undefined,
        created_by: user.user_id,
        name: invName || undefined,
        phone: fullPhone,
      });
      // After creation, auto-send via SMS
      if (result?.token) {
        const link = getInviteLink(result.token);
        await sendSms(fullPhone, link, invName);
      }
    } catch (e) {
      console.error("Invitation error:", e);
    }
    setInvName("");
    setInvPhone("");
    setShowInvite(false);
    setCreating(false);
  };

  const handleCreateAndWhatsApp = async () => {
    const fullPhone = getFullPhone();
    if (!fullPhone) return;
    setCreating(true);
    try {
      const result = await onCreateInvitation({
        role: invRole,
        group_id: invGroupId || undefined,
        created_by: user.user_id,
        name: invName || undefined,
        phone: fullPhone,
      });
      if (result?.token) {
        const link = getInviteLink(result.token);
        openWhatsApp(fullPhone, link, invName);
      }
    } catch (e) {
      console.error("Invitation error:", e);
    }
    setInvName("");
    setInvPhone("");
    setShowInvite(false);
    setCreating(false);
  };

  const getInviteLink = (token: string) => {
    const base = window.location.origin;
    return `${base}/invite?token=${token}`;
  };

  const sendSms = async (phone: string, link: string, name?: string) => {
    setSendingSms(phone);
    try {
      const { supabase } = await import("@/integrations/supabase/client");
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
  };

  const openWhatsApp = (phone: string, link: string, name?: string) => {
    const greeting = name ? `Salam ${name} !` : "Salam !";
    const text = `${greeting}\nVous êtes invité(e) à rejoindre Cofeel. Cliquez sur ce lien pour vous inscrire :\n${link}`;
    const url = `https://wa.me/${phone.replace("+", "")}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  };

  const copyLink = (token: string) => {
    navigator.clipboard.writeText(getInviteLink(token));
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(""), 2000);
  };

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

        {/* MEMBERS MANAGEMENT */}
        {admin && (
          <button className="btn bg" style={{ marginBottom: 8, width: "100%" }} onClick={onOpenMembers}>
            👥 Gérer les Membres
          </button>
        )}
        {admin && (
          <button className="btn bg" style={{ marginBottom: 14, width: "100%" }} onClick={onOpenGroups}>
            🏘️ Gérer les Groupes
          </button>
        )}

        {/* INVITATION SECTION */}
        {canInvite && (
          <>
            <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 8, marginTop: 8 }}>📨 Invitations</div>
            {!showInvite ? (
              <button className="btn bg" style={{ marginBottom: 10, width: "100%" }} onClick={() => setShowInvite(true)}>
                + Inviter un Membre
              </button>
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

            {/* List recent invitations */}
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

        {/* NOTIFICATIONS */}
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

// ══════════════════════════════════════════════════════════════════
// APP ROOT
// ══════════════════════════════════════════════════════════════════

export default function CofeelApp() {
  const { user: authUser, profile, signOut, isDemo } = useAuth();
  const [page, setPage] = useState("home");
  const [sheet, setSheet] = useState<any>(null);
  const { theme, toggleTheme } = useTheme();

  const { data: profiles = [] } = useProfiles();
  const { data: groups = [] } = useGroups();
  const { data: events = [] } = useEvents();
  const { data: contributions = [] } = useContributions();
  const { data: personalObjs = [] } = usePersonalObjectives();
  const { data: notifications = [] } = useNotifications(authUser?.id);
  useRealtimeNotifications(authUser?.id);
  const { data: invitations = [] } = useInvitations();
  const createInvitation = useCreateInvitation();

  const createContribution = useCreateContribution();
  const createNotification = useCreateNotification();
  const updateContribution = useUpdateContribution();
  const updateEvent = useUpdateEvent();
  const saveObjectives = useSaveObjectives();
  const createPersonalObj = useCreatePersonalObjective();
  const deletePersonalObj = useDeletePersonalObjective();
  const markRead = useMarkNotificationsRead();

  if (!profile) return null;

  const admin = isAdmin(profile.role);
  const unreadN = notifications.filter((n) => !n.read).length;
  const pendingV = contributions.filter((c) => {
    if (c.supervisor_ok || c.status === "rejected") return false;
    const ev = events.find((e) => e.id === c.event_id);
    if (!ev) return false;
    if (admin) return true;
    if (canCollect(profile.id, ev) && !c.collector_ok) return true;
    if (canSupervise(profile.id, ev) && c.collector_ok && !c.supervisor_ok) return true;
    return false;
  }).length;

  const PAGES: Record<string, string> = { home: "Accueil", events: "Événements", validate: "Validation", reports: "Rapports", more: "Menu", members: "Membres", groups: "Groupes", profile: "Mon Profil" };
  const NAV = [
    { id: "home", ic: "🏠", lb: "Accueil", badge: 0 },
    { id: "events", ic: "🎯", lb: "Évènements", badge: 0 },
    { id: "validate", ic: "✅", lb: "Valider", badge: pendingV },
    { id: "reports", ic: "📊", lb: "Rapports", badge: 0 },
    { id: "more", ic: "☰", lb: "Plus", badge: unreadN },
  ];

  const demoAlert = () => { alert("🎮 Mode Démo : cette action n'est pas disponible."); };

  const handleContribute = (data: any) => {
    if (isDemo) { demoAlert(); setSheet(null); return; }
    createContribution.mutate(data);
    const ev = sheet?.event;
    if (ev) {
      createNotification.mutate({ icon: "💰", title: "Contribution Soumise", body: `${profile.name} a soumis ${fmt(data.amount)} via ${METHOD_LABELS[data.method as PaymentMethod]}.`, target_user_id: null });
    }
    setSheet(null);
  };

  const handleValidate = (id: string, type: "collector" | "supervisor") => {
    if (type === "collector") {
      updateContribution.mutate({ id, collector_ok: true, status: "pending_supervisor" });
    } else {
      updateContribution.mutate({ id, supervisor_ok: true, status: "validated" });
    }
  };

  const handleReject = (id: string) => {
    updateContribution.mutate({ id, status: "rejected" });
  };

  const handleStatusChange = (id: string, status: "active" | "closed") => {
    updateEvent.mutate({ id, status });
  };

  const handleSaveObjectives = (objs: any[]) => {
    const ev = sheet?.event;
    if (ev) saveObjectives.mutate({ eventId: ev.id, objectives: objs });
    setSheet(null);
  };

  return (
    <div className="cofeel-app">
      <div className="pscreen">
        {isDemo && (
          <div style={{ background: "linear-gradient(90deg, #E8B95A, #F59E0B)", color: "#06080F", textAlign: "center", padding: "4px 8px", fontSize: 11, fontWeight: 700, letterSpacing: 0.5 }}>
            🎮 DÉMO — {ROLE_LABELS[profile.role]} ({profile.name})
          </div>
        )}
        {/* TOPBAR */}
        <div className="tb">
          {page === "home"
            ? <div className="tb-logo"><div className="tb-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <text x="2" y="17" fontFamily="Playfair Display,serif" fontWeight="700" fontSize="16" fill="#06080F">C</text>
                <path d="M17 7.5c-.8-1.2-2.2-1.5-3.2-.5L13 7.8l-.8-.8c-1-.9-2.4-.7-3.2.5-.7 1.1-.4 2.5.6 3.4L13 14l3.4-3.1c1-.9 1.3-2.3.6-3.4z" fill="#EF4444" />
              </svg>
            </div><span className="tb-name">Cofeel</span></div>
            : <span className="tb-title">{PAGES[page]}</span>
          }
          <div className="tbr">
            <ThemeToggleButton theme={theme} onToggle={toggleTheme} />
            <div className="upill" onClick={() => setPage("profile")}>
              <Av init={profile.avatar} color={ROLE_COLORS[profile.role]} size={26} />
              <span className="upill-n">{profile.name.split(" ")[0]}</span>
            </div>
            <div className="ib" style={{ position: "relative" }} onClick={() => setPage("more")}>
              🔔{unreadN > 0 && <div className="nd" />}
            </div>
          </div>
        </div>

        {/* PAGES */}
        {page === "home" && <Home user={profile} profile={profile} events={events} contributions={contributions} personalObjs={personalObjs} setSheet={setSheet} />}
        {page === "events" && <EventsPage user={profile} events={events} profiles={profiles} setSheet={setSheet} onStatusChange={handleStatusChange} />}
        {page === "validate" && <ValidatePage user={profile} events={events} contributions={contributions} profiles={profiles} onValidate={handleValidate} onReject={handleReject} />}
        {page === "reports" && <ReportsPage profiles={profiles} events={events} contributions={contributions} />}
        {page === "more" && <MorePage user={profile} notifications={notifications} profiles={profiles} groups={groups} invitations={invitations} onMarkRead={(ids) => markRead.mutate(ids)} onSignOut={signOut} onCreateInvitation={(inv) => createInvitation.mutateAsync(inv)} onOpenMembers={() => setPage("members")} onOpenGroups={() => setPage("groups")} />}
        {page === "members" && <MembersPage user={profile} profiles={profiles} groups={groups} onBack={() => setPage("more")} />}
        {page === "groups" && <GroupsManager groups={groups} profiles={profiles} onBack={() => setPage("more")} />}
        {page === "profile" && <ProfilePage user={profile} onBack={() => setPage("home")} />}

        {/* SHEETS */}
        {sheet?.type === "contribute" && <ContributeSheet event={sheet.event} userId={authUser!.id} personalObjs={personalObjs} onClose={() => setSheet(null)} onSubmit={handleContribute} />}
        {sheet?.type === "objectives" && <ObjectivesSheet event={sheet.event} onClose={() => setSheet(null)} onSave={handleSaveObjectives} />}
        {sheet?.type === "personal_obj" && <PersonalObjSheet userId={authUser!.id} events={events} personalObjs={personalObjs} onClose={() => setSheet(null)} onCreate={(o) => { createPersonalObj.mutate(o); }} onDelete={(id) => { deletePersonalObj.mutate(id); }} />}

        {/* BOTTOM NAV */}
        <div className="bnav">
          {NAV.map((n) => (
            <div key={n.id} className={`bni${page === n.id ? " on" : ""}`} onClick={() => setPage(n.id)}>
              {n.badge > 0 && <div className="nbadge">{n.badge}</div>}
              <div className="bni-ic">{n.ic}</div>
              <div className="bni-lb" style={{ color: page === n.id ? "var(--gold)" : "var(--muted)" }}>{n.lb}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
