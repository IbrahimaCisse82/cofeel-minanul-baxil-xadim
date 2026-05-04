interface Props {
  minutesAgo: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function DuplicateConfirmModal({ minutesAgo, onConfirm, onCancel }: Props) {
  return (
    <div className="sov fi-a" onClick={(e) => (e.target as HTMLElement).className === "sov fi-a" && onCancel()} role="dialog" aria-label="Confirmation de doublon">
      <div className="sh" style={{ maxWidth: 380 }}>
        <div className="shp" />
        <div style={{ padding: "20px 16px", textAlign: "center" }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>⚠️</div>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Doublon possible</div>
          <div style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.6, marginBottom: 16 }}>
            Une contribution similaire a déjà été soumise il y a <strong>{minutesAgo}</strong> minute{minutesAgo > 1 ? "s" : ""}.
            Voulez-vous vraiment en soumettre une nouvelle ?
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn bo" style={{ flex: 1 }} onClick={onCancel}>Annuler</button>
            <button className="btn bg" style={{ flex: 1 }} onClick={onConfirm}>Oui, soumettre quand même</button>
          </div>
        </div>
      </div>
    </div>
  );
}
