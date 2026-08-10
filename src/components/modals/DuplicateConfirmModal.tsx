import { useTranslation } from "react-i18next";

interface Props {
  minutesAgo: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function DuplicateConfirmModal({ minutesAgo, onConfirm, onCancel }: Props) {
  const { t } = useTranslation();
  return (
    <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && onCancel()} role="dialog" aria-label={t("modals.duplicateTitle")}>
      <div className="sh" style={{ maxWidth: 380 }}>
        <div className="shp" />
        <div style={{ padding: "20px 16px", textAlign: "center" }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>⚠️</div>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>{t("modals.duplicateTitle")}</div>
          <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 16 }}>
            {t("modals.duplicateBody", { count: minutesAgo })}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn bo" style={{ flex: 1 }} onClick={onCancel}>{t("common.cancel")}</button>
            <button className="btn bg" style={{ flex: 1 }} onClick={onConfirm}>{t("modals.duplicateConfirm")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
