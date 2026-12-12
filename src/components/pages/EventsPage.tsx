import { toast } from "sonner";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Av, Pb } from "@/components/ui-cofeel";
import { useCreateEvent } from "@/hooks/useCofeelData";
import { useAuth } from "@/hooks/useAuth";
import { hasPermission } from "@/types/permissions";
import {
  fmt, pct, today, isAdmin,
  ROLE_LABELS, ROLE_COLORS,
  type ProfileWithRole, type EventWithObjectives, type Contribution,
  type NewEvent, type SheetState,
} from "@/types/cofeel";

interface Props {
  user: ProfileWithRole;
  events: EventWithObjectives[];
  contributions: Contribution[];
  profiles: ProfileWithRole[];
  setSheet: (s: SheetState) => void;
  onStatusChange: (id: string, status: "active" | "closed") => void;
  onForceClose: (eventId: string) => void;
}

function CreateEventForm({ profiles, onSubmit }: { profiles: ProfileWithRole[]; onSubmit: (data: NewEvent) => void }) {
  const { t } = useTranslation();
  const [f, setF] = useState({ title: "", description: "", startDate: today(), endDate: "", managerId: "", collectorId: "", supervisorId: "" });
  type FormKey = keyof typeof f;
  const s = (k: FormKey, v: string) => setF((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = () => {
    if (!f.title || !f.endDate || !f.managerId || !f.collectorId || !f.supervisorId) {
      toast.error(t("events.requiredFields"));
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
      <div className="fg"><label className="fl">{t("events.titleField")}</label><input className="fi" value={f.title} onChange={(e) => s("title", e.target.value)} placeholder="Ex: Collecte Ramadan 2025" /></div>
      <div className="fg"><label className="fl">{t("events.description")}</label><textarea className="fi" rows={2} value={f.description} onChange={(e) => s("description", e.target.value)} /></div>
      <div className="frow">
        <div className="fg"><label className="fl">{t("events.start")}</label><input type="date" className="fi" value={f.startDate} onChange={(e) => s("startDate", e.target.value)} /></div>
        <div className="fg"><label className="fl">{t("events.end")}</label><input type="date" className="fi" value={f.endDate} onChange={(e) => s("endDate", e.target.value)} /></div>
      </div>
      {([["managerId", t("events.manager")], ["collectorId", t("events.collector")], ["supervisorId", t("events.supervisor")]] as [FormKey, string][]).map(([k, lbl]) => (
        <div key={k} className="fg"><label className="fl">{lbl} *</label>
          <select className="fi" value={f[k]} onChange={(e) => s(k, e.target.value)}>
            <option value="">{t("events.choose")}</option>
            {profiles.map((u) => <option key={u.id} value={u.id}>{u.name} · {ROLE_LABELS[u.role]}</option>)}
          </select>
        </div>
      ))}
      <button className="btn bg" onClick={handleSubmit}>{t("events.createSubmit")}</button>
    </>
  );
}

export default function EventsPage({ user, events, contributions, profiles, setSheet, onStatusChange, onForceClose }: Props) {
  const { t } = useTranslation();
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
        {admin && <button className="btn bg" style={{ marginBottom: 14 }} onClick={() => setShowCreate(true)}>{t("events.create")}</button>}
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
                    {t("events.inactiveAssignee", { role: collectorInactive ? t("events.collector") : t("events.supervisor") })}
                  </div>
                )}

                {/* Past end date with pending contributions */}
                {hasPendingPastDate && (
                  <div style={{ background: "rgba(251,146,60,0.1)", border: "1px solid rgba(251,146,60,0.3)", borderRadius: 8, padding: "6px 10px", marginBottom: 8, fontSize: 11, color: "#FB923C", fontWeight: 600 }}>
                    {t("events.pastDatePending", { count: pendingContribs.length })}
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div><div className="etit">{ev.title}</div><div className="edat">📅 {ev.start_date} → {ev.end_date}</div></div>
                  <span className={`chip ${ev.status === "active" ? "cg" : "cm"}`}>{ev.status === "active" ? t("events.active") : t("events.closed")}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", margin: "9px 0 5px" }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color: "var(--goldL)" }}>{fmt(ev.total_collected)}</span>
                  <span style={{ fontSize: 11, color: "var(--muted)", alignSelf: "flex-end" }}>/ {fmt(tt)}</span>
                </div>
                <Pb val={p} h={6} color="linear-gradient(90deg,var(--green),#4ADE80)" />
                <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 3, marginBottom: 10 }}>{t("events.objectivesCount", { p, count: ev.event_objectives?.length || 0 })}</div>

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
                  {[[t("events.manager"), mgr], [t("events.collector"), col], [t("events.supervisor"), sup]].map(([lbl, u]) => u && (
                    <div key={lbl as string} style={{ display: "flex", alignItems: "center", gap: 5, background: "var(--s1)", border: "1px solid var(--bd)", borderRadius: 8, padding: "3px 8px" }}>
                      <span style={{ fontSize: 9, color: "var(--muted)" }}>{lbl as string}</span>
                      <Av init={(u as ProfileWithRole).avatar} color={ROLE_COLORS[(u as ProfileWithRole).role]} size={18} />
                      <span style={{ fontSize: 11, fontWeight: 600 }}>{(u as ProfileWithRole).name.split(" ")[0]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ecb" style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {ev.status === "active" && !hasInactiveAssignee && <button className="btn bg" style={{ padding: 11 }} onClick={() => setSheet({ type: "contribute", event: ev })}>{t("events.contribute")}</button>}
                {ev.status === "active" && hasInactiveAssignee && (
                  <button className="btn bg" style={{ padding: 11, opacity: 0.5 }} disabled>{t("events.contributeSuspended")}</button>
                )}
                {admin && (
                  <div style={{ display: "flex", gap: 7 }}>
                    <button className="btn bb sm" style={{ flex: 1 }} onClick={() => setSheet({ type: "objectives", event: ev })}>{t("events.objectives")}</button>
                    {ev.status === "active"
                      ? hasPendingPastDate && canForce
                        ? <button className="btn br sm" style={{ flex: 1 }} onClick={() => setConfirmForceClose(ev.id)}>{t("events.forceClose")}</button>
                        : <button className="btn br sm" style={{ flex: 1 }} onClick={() => onStatusChange(ev.id, "closed")}>{t("events.close")}</button>
                      : <button className="btn bgr sm" style={{ flex: 1 }} onClick={() => onStatusChange(ev.id, "active")}>{t("events.reopen")}</button>
                    }
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {events.length === 0 && <div className="card cp2"><div className="empty"><div className="empty-ic">🎯</div><div className="empty-t">{t("events.empty")}</div></div></div>}
        <div style={{ height: 16 }} />
      </div>

      {/* Force Close Confirmation */}
      {confirmForceClose && (
        <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && setConfirmForceClose(null)} role="dialog" aria-label={t("events.forceCloseTitle")}>
          <div className="sh" style={{ maxWidth: 380 }}>
            <div className="shp" />
            <div style={{ padding: "20px 16px", textAlign: "center" }}>
              <div style={{ fontSize: 36, marginBottom: 10 }}>⚡</div>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>{t("events.forceCloseTitle")}</div>
              <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 16 }}>
                {t("events.forceCloseBody")}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn bo" style={{ flex: 1 }} onClick={() => setConfirmForceClose(null)}>{t("common.cancel")}</button>
                <button className="btn br" style={{ flex: 1 }} onClick={() => { onForceClose(confirmForceClose); setConfirmForceClose(null); }}>{t("events.forceCloseTitle")}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && setShowCreate(false)}>
          <div className="sh">
            <div className="shp" />
            <div className="shh"><span className="sht">{t("events.createTitle")}</span><button className="shx" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="shb">
              <CreateEventForm profiles={profiles} onSubmit={(data) => {
                if (isDemo) { toast.error(t("events.demoDisabled")); return; }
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
