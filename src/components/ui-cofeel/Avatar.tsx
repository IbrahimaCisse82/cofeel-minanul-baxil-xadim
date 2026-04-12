import { memo } from "react";

interface AvatarProps {
  init?: string | null;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}

export const Av = memo(function Av({ init, color, size = 32, style }: AvatarProps) {
  return (
    <div
      className="av"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        background: (color || "#888") + "22",
        color: color || "#888",
        ...style,
      }}
    >
      {init}
    </div>
  );
});
