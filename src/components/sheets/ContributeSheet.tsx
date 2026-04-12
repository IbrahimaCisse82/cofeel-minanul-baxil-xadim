import { useState } from "react";
import { Sheet } from "@/components/ui-cofeel";
import {
  fmt, today, nowT, METHOD_LABELS, METHODS,
  type EventWithObjectives, type PersonalObjective, type PaymentMethod,
} from "@/types/cofeel";

interface Props {
  event: EventWithObjectives;
  userId: string;
  personalObjs: PersonalObjective[];
  onClose: () => void;
  onSubmit: (data: any) => void;
}

export function ContributeSheet({ event: ev, userId, personalObjs, onClose, onSubmit }: Props) {
  const [f, setF] = useState({
    objectiveId: ev.event_objectives?.[0]?.id || "",
    personalObjId: "",
    amount: "",
    method: "wave" as PaymentMethod,
    date: today(),
    time: nowT(),
    notes: "",
    screenshotName: "",
  });
  const s = (k: string, v: any) => setF((prev) => ({ ...prev, [k]: v }));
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
        <input type="number" className="fi fi-xl" placeholder="25 000" value={f.amount} onChange={(e) => s("amount", e.target.value)} min="1" />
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
        const amount = Number(f.amount);
        if (!amount || amount <= 0 || !f.time) { alert("Montant valide et heure sont obligatoires"); return; }
        if (amount > 100_000_000) { alert("Montant trop élevé"); return; }
        onSubmit({
          event_id: ev.id,
          objective_id: f.objectiveId || undefined,
          personal_obj_id: f.personalObjId || undefined,
          user_id: userId,
          amount,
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
