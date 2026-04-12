import { useCallback, type ReactNode } from "react";

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Sheet({ title, onClose, children }: SheetProps) {
  const handleOverlayClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).className === "sov fi-a") onClose();
    },
    [onClose],
  );

  return (
    <div className="sov fi-a" onClick={handleOverlayClick}>
      <div className="sh">
        <div className="shp" />
        <div className="shh">
          <span className="sht">{title}</span>
          <button className="shx" onClick={onClose} aria-label="Fermer">
            ✕
          </button>
        </div>
        <div className="shb">{children}</div>
      </div>
    </div>
  );
}
