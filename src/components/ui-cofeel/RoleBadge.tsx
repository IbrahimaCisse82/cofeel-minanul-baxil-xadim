import { memo } from "react";
import { ROLE_LABELS, ROLE_COLORS, type AppRole } from "@/types/cofeel";

export const RoleBadge = memo(function RoleBadge({ role }: { role: AppRole }) {
  const c = ROLE_COLORS[role] || "#888";
  const label = ROLE_LABELS[role] || role;
  return (
    <span
      style={{
        fontSize: 10,
        background: c + "18",
        color: c,
        border: `1px solid ${c}28`,
        borderRadius: 10,
        padding: "2px 8px",
        fontWeight: 700,
        display: "inline-block",
      }}
    >
      {label}
    </span>
  );
});
