import { toast } from "sonner";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui-cofeel";
import { fmt, type EventWithObjectives, type PersonalObjective, type NewPersonalObjective } from "@/types/cofeel";

interface Props {
  userId: string;
  events: EventWithObjectives[];
  personalObjs: PersonalObjective[];
  onClose: () => void;
  onCreate: (o: NewPersonalObjective) => void;
  onDelete: (id: string) => void;
}

export function PersonalObjSheet({ userId, events, personalObjs, onClose, onCreate, onDelete }: Props) {
  const { t } = useTranslation();
  const activeEvts = events.filter((e) => e.status === "active");
  const [f, setF] = useState({ eventId: activeEvts[0]?.id || "", title: "", targetAmount: "", note: "" });
  const s = (k: string, v: string) => setF((prev) => ({ ...prev, [k]: v }));
  const mine = personalObjs.filter((p) => p.user_id === userId);

  return (
    <Sheet title={t("personalObj.title")} onClose={onClose}>
      {mine.map((po) => {
        const ev = events.find((e) => e.id === po.event_id);
        return (
          <div key={po.id} className="pob mine">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{po.title}</div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{ev?.title} · {t("personalObj.target")}: {fmt(po.target_amount)}</div>
              </div>
              <button className="btn br xs" onClick={() => onDelete(po.id)}>✕</button>
            </div>
          </div>
        );
      })}
      <div className="dvd" />
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>{t("personalObj.add")}</div>
      <div className="fg">
        <label className="fl">{t("personalObj.event")}</label>
        <select className="fi" value={f.eventId} onChange={(e) => s("eventId", e.target.value)}>
          {activeEvts.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
        </select>
      </div>
      <div className="fg">
        <label className="fl">{t("personalObj.titleField")}</label>
        <input className="fi" value={f.title} onChange={(e) => s("title", e.target.value)} placeholder={t("personalObj.titlePh")} />
      </div>
      <div className="fg">
        <label className="fl">{t("personalObj.amount")}</label>
        <input type="number" className="fi" value={f.targetAmount} onChange={(e) => s("targetAmount", e.target.value)} min="1" />
      </div>
      <div className="fg">
        <label className="fl">{t("personalObj.note")}</label>
        <textarea className="fi" rows={2} value={f.note} onChange={(e) => s("note", e.target.value)} />
      </div>
      <button className="btn bg" onClick={() => {
        if (!f.title || !f.targetAmount || !f.eventId) { toast.error(t("personalObj.fillFields")); return; }
        onCreate({ user_id: userId, event_id: f.eventId, title: f.title, target_amount: +f.targetAmount, note: f.note || undefined });
        setF({ eventId: activeEvts[0]?.id || "", title: "", targetAmount: "", note: "" });
      }}>
        {t("personalObj.submit")}
      </button>
    </Sheet>
  );
}
