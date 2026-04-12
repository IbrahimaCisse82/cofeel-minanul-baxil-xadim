import { memo } from "react";

export const Toggle = memo(function Toggle({
  on,
  onToggle,
}: {
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="tog"
      role="switch"
      aria-checked={on}
      tabIndex={0}
      style={{ background: on ? "var(--green)" : "var(--bd)" }}
      onClick={onToggle}
      onKeyDown={(e) => e.key === "Enter" && onToggle()}
    >
      <div className="tog-t" style={{ left: on ? 22 : 2 }} />
    </div>
  );
});
