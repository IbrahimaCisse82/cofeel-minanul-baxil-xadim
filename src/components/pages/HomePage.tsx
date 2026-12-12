import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Av, Pb, RoleBadge } from "@/components/ui-cofeel";
import { ContributionEvolutionChart, PaymentMethodChart, GoalsProgressChart } from "@/components/DashboardCharts";
import {
  fmt, pct,
  ROLE_COLORS, METHOD_LABELS,
  type ProfileWithRole, type EventWithObjectives, type Contribution, type PersonalObjective, type SheetState,
} from "@/types/cofeel";
import { hasPermission } from "@/types/permissions";

interface Props {
  user: ProfileWithRole;
  events: EventWithObjectives[];
  contributions: Contribution[];
  personalObjs: PersonalObjective[];
  setSheet: (s: SheetState) => void;
}

export default function HomePage({ user, events, contributions, personalObjs, setSheet }: Props) {
  const { t } = useTranslation();
  const myC = useMemo(() => contributions.filter((c) => c.user_id === user.user_id), [contributions, user.user_id]);
  const myTotal = useMemo(() => myC.reduce((s, c) => s + c.amount, 0), [myC]);
  const activeEvts = useMemo(() => events.filter((e) => e.status === "active"), [events]);
  const allTotal = useMemo(() => events.reduce((s, e) => s + (e.total_collected || 0), 0), [events]);
  const pendingCount = useMemo(() => contributions.filter((c) => !c.supervisor_ok && c.status !== "rejected").length, [contributions]);
  const myPObjs = useMemo(() => personalObjs.filter((p) => p.user_id === user.user_id), [personalObjs, user.user_id]);
  const canValidate = hasPermission(user.role, "validateAsCollector") || hasPermission(user.role, "validateAsSupervisor");

  return (
    <div className="screen">
      <div className="pg">
        <div style={{ padding: "8px 0 14px" }}>
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 2 }}>{t("home.greeting")}</div>
          <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 5 }}>{user.name}</div>
          <RoleBadge role={user.role} />
        </div>

        <div className="sg">
          {[
            { ic: "💰", v: fmt(allTotal), l: t("home.totalCollected"), bar: "linear-gradient(90deg,var(--gold),var(--goldL))", cls: "gold" },
            { ic: "🎯", v: String(activeEvts.length), l: t("home.activeEvents"), bar: "linear-gradient(90deg,var(--green),#4ADE80)", cls: "green" },
            { ic: "💸", v: fmt(myTotal), l: t("home.myContributions"), bar: "linear-gradient(90deg,var(--blue),#60A5FA)", cls: "blue" },
            canValidate
              ? { ic: "⏳", v: String(pendingCount), l: t("home.toValidate"), bar: "linear-gradient(90deg,var(--purple),#C4B5FD)", cls: "purple" }
              : { ic: "🎯", v: String(myPObjs.length), l: t("home.myPersonalGoals"), bar: "linear-gradient(90deg,var(--purple),#C4B5FD)", cls: "purple" },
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
            <div className="sech">
              <span className="sect">{t("home.myPersonalGoals")}</span>
              <button className="seca" onClick={() => setSheet({ type: "personal_obj" })}>{t("common.add")}</button>
            </div>
            {myPObjs.map((po) => {
              const ev = events.find((e) => e.id === po.event_id);
              const done = contributions
                .filter((c) => c.user_id === user.user_id && c.event_id === po.event_id && c.supervisor_ok)
                .reduce((s, c) => s + c.amount, 0);
              const p = pct(done, po.target_amount);
              return (
                <div key={po.id} className="pob mine">
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{po.title}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{ev?.title}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontWeight: 800, color: "var(--goldL)", fontSize: 14 }}>{fmt(done)}</div>
                      <div style={{ fontSize: 10, color: "var(--muted)" }}>/ {fmt(po.target_amount)}</div>
                    </div>
                  </div>
                  <Pb val={p} h={6} />
                  <div style={{ fontSize: 10, color: p >= 100 ? "var(--green)" : "var(--muted)", marginTop: 3 }}>
                    {p >= 100 ? t("home.goalReached") : t("home.percentReached", { p })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ marginBottom: 14 }}>
          <div className="sech"><span className="sect">{t("home.activeEventsTitle")}</span></div>
          {activeEvts.length === 0
            ? <div className="card cp2"><div className="empty"><div className="empty-ic">🎯</div><div className="empty-t">{t("home.noActiveEvent")}</div></div></div>
            : activeEvts.map((ev) => {
              const tt = ev.event_objectives?.reduce((s, o) => s + o.target_amount, 0) || 0;
              const p = pct(ev.total_collected, tt);
              return (
                <div key={ev.id} className="ec su">
                  <div className="ech">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                      <div><div className="etit">{ev.title}</div><div className="edat">{ev.start_date} → {ev.end_date}</div></div>
                      <span className="chip cg">{t("home.active")}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ fontSize: 18, fontWeight: 800, color: "var(--goldL)" }}>{fmt(ev.total_collected)}</span>
                      <span style={{ fontSize: 11, color: "var(--muted)", alignSelf: "flex-end" }}>/ {fmt(tt)}</span>
                    </div>
                    <Pb val={p} h={6} color="linear-gradient(90deg,var(--green),#4ADE80)" />
                    <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 3 }}>{t("home.percentReached", { p })}</div>
                  </div>
                  <div className="ecb">
                    <button className="btn bg" style={{ padding: 12 }} onClick={() => setSheet({ type: "contribute", event: ev })}>{t("home.contribute")}</button>
                  </div>
                </div>
              );
            })
          }
        </div>

        <ContributionEvolutionChart contributions={contributions} />
        <PaymentMethodChart contributions={contributions} />
        <GoalsProgressChart events={events} personalObjs={personalObjs} contributions={contributions} userId={user.user_id} />

        <div style={{ marginBottom: 14 }}>
          <div className="sech"><span className="sect">{t("home.recentContributions")}</span></div>
          <div className="card cp2">
            {myC.length === 0
              ? <div className="empty"><div className="empty-ic">💸</div><div className="empty-t">{t("home.noContribution")}</div></div>
              : myC.slice(0, 4).map((c) => {
                const ev = events.find((e) => e.id === c.event_id);
                return (
                  <div key={c.id} className="li">
                    <div style={{ width: 38, height: 38, borderRadius: 11, background: "var(--goldG)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>💰</div>
                    <div className="li-m">
                      <div className="li-t">{fmt(c.amount)} · {METHOD_LABELS[c.method]}</div>
                      <div className="li-s">{ev?.title} · {c.date}</div>
                    </div>
                    <span className={`chip ${c.supervisor_ok ? "cg" : c.collector_ok ? "cb" : "ca"}`}>
                      {c.supervisor_ok ? t("status.validated") : c.collector_ok ? t("status.awaitingSupervisor") : t("status.inProgress")}
                    </span>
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
