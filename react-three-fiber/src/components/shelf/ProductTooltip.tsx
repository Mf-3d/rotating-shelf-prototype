import { Html } from "@react-three/drei";
import { useEffect, useState } from "react";

type ProductTooltipProps = {
  name: string;
};

export function ProductTooltip({ name }: ProductTooltipProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setVisible(true);
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Html
      position={[0, 0.8, 0]}
      center
      style={{
        pointerEvents: "none",
        whiteSpace: "nowrap",
      }}
    >
      <div
        style={{
          padding: "4px 9px",
          borderRadius: "5px",
          background: "rgba(12, 20, 30, 0.9)",
          border: "1px solid #35D9FF",
          color: "#FFFFFF",
          fontSize: "11px",
          fontWeight: 600,
          letterSpacing: "0.04em",
          boxShadow: "0 0 10px rgba(53, 217, 255, 0.2)",
          opacity: visible ? 1 : 0,
          transition: "opacity 250ms steps(4, end)",
        }}
      >
        {name}
      </div>
    </Html>
  );
}