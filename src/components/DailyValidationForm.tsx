import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useCreateDailyValidation } from "@/hooks/useCofeelData";
import {
  fmt, today, isAdmin,
  type ProfileWithRole, type EventWithObjectives, type Contribution,
} from "@/types/cofeel";
import "./cofeel.css";

interface Props {
  user: ProfileWithRole;
  events: EventWithObjectives[];
  contributions: Contribution[];
}

export default function DailyValidationForm({ user, events, contributions }: Props) {
  const { t } = useTranslation();
  const [selectedEvent, setSelectedEvent] = useState(events.find((e) => e.status === "active")?.id || "");
  const [selectedDate, setSelectedDate] = useState(today());
  const [confirmed, setConfirmed] = useState(false);
  const createValidation = useCreateDailyValidation();

  const admin = isAdmin(user.role);

  const dayContribs = useMemo(() => {
    return contributions.filter(
      (c) => c.event_id === selectedEvent && c.date === selectedDate && c.supervisor_ok
    );
  }, [contributions, selectedEvent, selectedDate]);

  const dayTotal = dayContribs.reduce((s, c) => s + c.amount, 0);

  const ev = events.find((e) => e.id === selectedEvent);
  const alreadyValidated = ev?.daily_validations?.some(
    (dv) => dv.date === selectedDate
  );

  const handleValidate = () => {
    if (!selectedEvent || !selectedDate) return;
    createValidation.mutate(
      { event_id: selectedEvent, date: selectedDate, total: dayTotal, validated_by: user.user_id },
      { onSuccess: () => setConfirmed(true) }
    );
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>{t("daily.title")}</div>

      <div className="card cp2" style={{ padding: 14 }}>
        <div className="fg">
          <label className="fl">{t("daily.event")}</label>
          <select className="fi" value={selectedEvent} onChange={(e) => { setSelectedEvent(e.target.value); setConfirmed(false); }}>
            <option value="">{t("daily.choose")}</option>
            {events.filter((e) => e.status === "active").map((e) => (
              <option key={e.id} value={e.id}>{e.title}</option>
            ))}
          </select>
        </div>

        <div className="fg">
          <label className="fl">{t("daily.date")}</label>
          <input type="date" className="fi" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setConfirmed(false); }} />
        </div>

        {selectedEvent && (
          <>
            <div style={{ background: "var(--s2)", borderRadius: 10, padding: "10px 12px", border: "1px solid var(--bd)", marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("daily.dayTotal")}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "var(--goldL)", marginTop: 2 }}>{fmt(dayTotal)}</div>
                </div>
                <div style={{ fontSize: 28 }}>{dayContribs.length > 0 ? "💰" : "📭"}</div>
              </div>
              <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                {t("daily.countValidated", { count: dayContribs.length })}
              </div>
            </div>

            {alreadyValidated ? (
              <div className="al al-s">{t("daily.already")}</div>
            ) : confirmed ? (
              <div className="al al-s">{t("daily.done")}</div>
            ) : dayContribs.length === 0 ? (
              <div className="al al-i">{t("daily.none")}</div>
            ) : (
              <button
                className="btn bg"
                style={{ width: "100%" }}
                onClick={handleValidate}
                disabled={createValidation.isPending}
              >
                {createValidation.isPending ? t("daily.pending") : t("daily.submit", { total: fmt(dayTotal) })}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
