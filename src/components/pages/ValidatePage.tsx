import { useMemo } from "react";
import { Av, StepBar } from "@/components/ui-cofeel";
import DailyValidationForm from "@/components/DailyValidationForm";
import {
  fmt, isAdmin, canCollect, canSupervise,
  ROLE_COLORS, METHOD_LABELS,
  type ProfileWithRole, type EventWithObjectives, type Contribution,
} from "@/types/cofeel";

interface Props {
  user: ProfileWithRole;
  contributions: Contribution[];
  events: EventWithObjectives[];
  profiles: ProfileWithRole[];
  onValidate: (id: string, type: "collector" | "supervisor") => void;
  onReject: (id: string) => void;
}

export default function ValidatePage({ user, contributions, events, profiles, onValidate, onReject }: Props) {
  const admin = isAdmin(user.role);

  const pending = useMemo(() => {
    return contributions.filter((c) => {
      if (c.supervisor_ok || c.status === "rejected") return false;
      const ev = events.find((e) => e.id === c.event_id);
      if (!ev) return false;
      if (admin) return true;
      if (canCollect(user.id, ev) && !c.collector_ok) return true;
      if (canSupervise(user.id, ev) && c.collector_ok && !c.supervisor_ok) return true;
      return false;
    });
  }, [contributions, events, admin, user.id]);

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
