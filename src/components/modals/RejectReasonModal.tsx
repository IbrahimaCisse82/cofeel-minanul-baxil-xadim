import { useState } from "react";
import { useTranslation } from "react-i18next";
import { REJECTION_REASONS, type RejectionReason } from "@/types/permissions";

interface Props {
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export default function RejectReasonModal({ onConfirm, onCancel }: Props) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<RejectionReason | "">("");
  const [customReason, setCustomReason] = useState("");

  const handleSubmit = () => {
    const reason = selected === "Autre" ? customReason.trim() : selected;
    if (!reason) return;
    onConfirm(reason);
  };

  return (
    <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && onCancel()} role="dialog" aria-label={t("modals.rejectTitle")}>
      <div className="sh" style={{ maxWidth: 400 }}>
        <div className="shp" />
        <div className="shh">
          <span className="sht">{t("modals.rejectTitle")}</span>
          <button className="shx" onClick={onCancel} aria-label={t("common.close")}>✕</button>
        </div>
        <div className="shb">
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>
            {t("modals.rejectHint")}
          </div>
          {REJECTION_REASONS.map((r) => (
            <label key={r} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", cursor: "pointer", fontSize: 13 }}>
              <input
                type="radio"
                name="rejection_reason"
                checked={selected === r}
                onChange={() => setSelected(r)}
                style={{ accentColor: "var(--gold)" }}
              />
              {r}
            </label>
          ))}
          {selected === "Autre" && (
            <div className="fg" style={{ marginTop: 8 }}>
              <label className="fl">{t("modals.rejectSpecify")}</label>
              <textarea
                className="fi"
                rows={2}
                maxLength={200}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder={t("modals.rejectPlaceholder")}
              />
              <div style={{ fontSize: 10, color: "var(--muted)", textAlign: "right" }}>{customReason.length}/200</div>
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button className="btn bo" style={{ flex: 1 }} onClick={onCancel}>{t("common.cancel")}</button>
            <button
              className="btn br"
              style={{ flex: 1 }}
              disabled={!selected || (selected === "Autre" && !customReason.trim())}
              onClick={handleSubmit}
            >
              {t("modals.rejectConfirm")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
