import { useState } from "react";
import { Sheet } from "@/components/ui-cofeel";
import { fmt, type EventWithObjectives, type PersonalObjective } from "@/types/cofeel";

interface Props {
  userId: string;
  events: EventWithObjectives[];
  personalObjs: PersonalObjective[];
  onClose: () => void;
  onCreate: (o: any) => void;
  onDelete: (id: string) => void;
}

export function PersonalObjSheet({ userId, events, personalObjs, onClose, onCreate, onDelete }: Props) {
  const activeEvts = events.filter((e) => e.status === "active");
  const [f, setF] = useState({ eventId: activeEvts[0]?.id || "", title: "", targetAmount: "", note: "" });
  const s = (k: string, v: string) => setF((prev) => ({ ...prev, [k]: v }));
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
      <div className="fg">
        <label className="fl">Événement *</label>
        <select className="fi" value={f.eventId} onChange={(e) => s("eventId", e.target.value)}>
          {activeEvts.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
        </select>
      </div>
      <div className="fg">
        <label className="fl">Titre *</label>
        <input className="fi" value={f.title} onChange={(e) => s("title", e.target.value)} placeholder="Ex: Mon engagement Ramadan" />
      </div>
      <div className="fg">
        <label className="fl">Montant Cible (FCFA) *</label>
        <input type="number" className="fi" value={f.targetAmount} onChange={(e) => s("targetAmount", e.target.value)} min="1" />
      </div>
      <div className="fg">
        <label className="fl">Note</label>
        <textarea className="fi" rows={2} value={f.note} onChange={(e) => s("note", e.target.value)} />
      </div>
      <button className="btn bg" onClick={() => {
        if (!f.title || !f.targetAmount || !f.eventId) { alert("Remplissez les champs"); return; }
        onCreate({ user_id: userId, event_id: f.eventId, title: f.title, target_amount: +f.targetAmount, note: f.note || undefined });
        setF({ eventId: activeEvts[0]?.id || "", title: "", targetAmount: "", note: "" });
      }}>
        Ajouter cet Objectif
      </button>
    </Sheet>
  );
}
