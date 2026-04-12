import { memo } from "react";

interface ProgressBarProps {
  val: number;
  color?: string;
  h?: number;
}

export const Pb = memo(function Pb({ val, color, h = 5 }: ProgressBarProps) {
  const bg = color || "linear-gradient(90deg,var(--gold),var(--goldL))";
  return (
    <div className="pb" style={{ height: h }}>
      <div
        className="pb-f"
        style={{ width: `${Math.min(val, 100)}%`, background: bg }}
      />
    </div>
  );
});
