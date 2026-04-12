import { useState } from "react";
import { Sheet } from "@/components/ui-cofeel";
import { type EventWithObjectives } from "@/types/cofeel";

interface Props {
  event: EventWithObjectives;
  onClose: () => void;
  onSave: (objs: { title: string; target_amount: number; collected?: number }[]) => void;
}

export function ObjectivesSheet({ event: ev, onClose, onSave }: Props) {
  const [objs, setObjs] = useState(ev.event_objectives?.map((o) => ({ ...o })) || []);
  const add = () =>
    setObjs([...objs, { id: crypto.randomUUID(), title: "", target_amount: 0, collected: 0, event_id: ev.id, created_at: "", updated_at: "" }]);
  const upd = (id: string, k: string, v: any) => setObjs(objs.map((o) => (o.id === id ? { ...o, [k]: v } : o)));
  const del = (id: string) => setObjs(objs.filter((o) => o.id !== id));

  return (
    <Sheet title={`Objectifs — ${ev.title}`} onClose={onClose}>
      {objs.map((obj) => (
        <div key={obj.id} style={{ background: "var(--s2)", borderRadius: 12, border: "1px solid var(--bd)", padding: "11px 13px", marginBottom: 9 }}>
          <div className="fg" style={{ marginBottom: 8 }}>
            <label className="fl">Titre</label>
            <input className="fi" value={obj.title} onChange={(e) => upd(obj.id, "title", e.target.value)} />
          </div>
          <div className="fg" style={{ marginBottom: 8 }}>
            <label className="fl">Montant Cible</label>
            <input type="number" className="fi" value={obj.target_amount} onChange={(e) => upd(obj.id, "target_amount", +e.target.value)} min="0" />
          </div>
          <button className="btn br xs" onClick={() => del(obj.id)}>✕ Supprimer</button>
        </div>
      ))}
      <button className="btn bo" style={{ marginBottom: 10 }} onClick={add}>＋ Ajouter un Objectif</button>
      <button className="btn bg" onClick={() => onSave(objs.map((o) => ({ title: o.title, target_amount: o.target_amount, collected: o.collected })))}>
        Sauvegarder
      </button>
    </Sheet>
  );
}
