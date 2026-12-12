import { toast } from "sonner";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui-cofeel";
import DuplicateConfirmModal from "@/components/modals/DuplicateConfirmModal";
import { useExchangeRate, eurToFcfa, DEFAULT_EUR_FCFA_RATE } from "@/hooks/cofeel/useExchangeRateData";
import {
  fmt, today, nowT, METHOD_LABELS, METHODS,
  type EventWithObjectives, type PersonalObjective, type PaymentMethod,
  type Contribution, type NewContribution,
} from "@/types/cofeel";

interface Props {
  event: EventWithObjectives;
  userId: string;
  personalObjs: PersonalObjective[];
  contributions: Contribution[];
  onClose: () => void;
  onSubmit: (data: NewContribution) => void;
}

export function ContributeSheet({ event: ev, userId, personalObjs, contributions, onClose, onSubmit }: Props) {
  const { t } = useTranslation();
  const { data: rateData } = useExchangeRate();
  const rate = rateData?.rate ?? DEFAULT_EUR_FCFA_RATE;

  const [f, setF] = useState({
    objectiveId: ev.event_objectives?.[0]?.id || "",
    personalObjId: "",
    amount: "",
    method: "wave" as PaymentMethod,
    date: today(),
    time: nowT(),
    notes: "",
    screenshotName: "",
    currency: "FCFA" as "FCFA" | "EUR",
  });
  const [showDuplicateModal, setShowDuplicateModal] = useState<number | null>(null);

  const s = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((prev) => ({ ...prev, [k]: v }));
  const myPO = personalObjs.filter((p) => p.user_id === userId && p.event_id === ev.id);

  const fcfaAmount = useMemo(() => {
    const amt = Number(f.amount);
    if (!amt) return 0;
    return f.currency === "EUR" ? eurToFcfa(amt, rate) : amt;
  }, [f.amount, f.currency, rate]);

  const checkDuplicateAndSubmit = () => {
    const amount = fcfaAmount;
    if (!amount || amount <= 0 || !f.time) { toast.error(t("contribute.invalid")); return; }
    if (amount > 100_000_000) { toast.error(t("contribute.tooHigh")); return; }

    // Check for duplicate (same user, same amount, same method, same event, within 10 minutes)
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const duplicate = contributions.find(
      (c) => c.user_id === userId && c.amount === amount && c.method === f.method && c.event_id === ev.id && c.created_at > tenMinAgo
    );

    if (duplicate) {
      const minutesAgo = Math.round((Date.now() - new Date(duplicate.created_at).getTime()) / 60000);
      setShowDuplicateModal(minutesAgo);
      return;
    }

    doSubmit();
  };

  const doSubmit = () => {
    const amount = fcfaAmount;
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
      currency: f.currency,
      // Montant saisi en euros : conservé tel quel par le trigger calc_contribution_eur_amount
      eur_amount: f.currency === "EUR" ? Number(f.amount) : undefined,
    });
    setShowDuplicateModal(null);
  };

  return (
    <>
      <Sheet title={t("contribute.title", { event: ev.title })} onClose={onClose}>
        <div className="al al-i">{t("contribute.hint")}</div>
        {ev.event_objectives && ev.event_objectives.length > 0 && (
          <div className="fg"><label className="fl">{t("contribute.eventGoal")}</label>
            <select className="fi" value={f.objectiveId} onChange={(e) => s("objectiveId", e.target.value)}>
              {ev.event_objectives.map((o) => <option key={o.id} value={o.id}>{o.title} ({fmt(o.target_amount)})</option>)}
            </select>
          </div>
        )}
        {myPO.length > 0 && (
          <div className="fg"><label className="fl">{t("contribute.personalGoal")}</label>
            <select className="fi" value={f.personalObjId} onChange={(e) => s("personalObjId", e.target.value)}>
              <option value="">{t("contribute.none")}</option>
              {myPO.map((p) => <option key={p.id} value={p.id}>{p.title} · {t("contribute.target")} {fmt(p.target_amount)}</option>)}
            </select>
          </div>
        )}

        {/* Currency selector */}
        <div className="fg">
          <label className="fl">{t("contribute.currency")}</label>
          <div className="mpills">
            {(["FCFA", "EUR"] as const).map((c) => (
              <span key={c} className={`mpill${f.currency === c ? " sel" : ""}`} onClick={() => s("currency", c)}>{c === "FCFA" ? "🇸🇳 FCFA" : "🇪🇺 EUR"}</span>
            ))}
          </div>
        </div>

        <div className="fg">
          <label className="fl">{t("contribute.amount", { cur: f.currency })}</label>
          <input type="number" className="fi fi-xl" placeholder={f.currency === "EUR" ? "50" : "25 000"} value={f.amount} onChange={(e) => s("amount", e.target.value)} min="1" />
          {f.currency === "EUR" && Number(f.amount) > 0 && (
            <div style={{ fontSize: 11, color: "var(--gold)", marginTop: 4 }}>
              {t("contribute.rateInfo", { eur: f.amount, fcfa: fmt(fcfaAmount), rate })}
            </div>
          )}
        </div>

        <div className="fg">
          <label className="fl">{t("contribute.method")}</label>
          <div className="mpills">
            {METHODS.map((m) => <span key={m} className={`mpill${f.method === m ? " sel" : ""}`} onClick={() => s("method", m)}>{METHOD_LABELS[m]}</span>)}
          </div>
        </div>
        <div className="frow">
          <div className="fg"><label className="fl">{t("contribute.date")}</label><input type="date" className="fi" value={f.date} onChange={(e) => s("date", e.target.value)} /></div>
          <div className="fg"><label className="fl">{t("contribute.time")}</label><input type="time" className="fi" value={f.time} onChange={(e) => s("time", e.target.value)} /></div>
        </div>
        <div className="fg"><label className="fl">{t("contribute.notes")}</label><textarea className="fi" rows={2} value={f.notes} onChange={(e) => s("notes", e.target.value)} placeholder={t("contribute.notesPlaceholder")} /></div>
        <button className="btn bg" onClick={checkDuplicateAndSubmit}>{t("contribute.submit")}</button>
      </Sheet>

      {showDuplicateModal !== null && (
        <DuplicateConfirmModal
          minutesAgo={showDuplicateModal}
          onConfirm={doSubmit}
          onCancel={() => setShowDuplicateModal(null)}
        />
      )}
    </>
  );
}
