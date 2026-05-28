import { X } from "lucide-react";
import type { PanelConfig } from "@/types/workspace";

interface TileWindowProps {
  panel: PanelConfig;
  isSelected: boolean;
  isLast: boolean;
  onSelect: () => void;
  onClose: () => void;
}

export function TileWindow({ panel, isSelected, isLast, onSelect, onClose }: TileWindowProps) {
  const { label, Icon } = panel;

  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRight: isLast ? "none" : "1px solid #e0e0e0",
        outline: isSelected ? "2px solid #111111" : "none",
        outlineOffset: "-2px",
        background: "#ffffff",
        cursor: "default",
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Title bar */}
      <div
        style={{
          height: 38,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingInline: 12,
          background: "#111111",
          borderBottom: isSelected ? "2px solid #4a90e2" : "2px solid transparent",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <Icon
            size={13}
            strokeWidth={1.8}
            style={{ color: "#ffffff", flexShrink: 0, opacity: 0.8 }}
          />
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "#ffffff",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </span>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          style={{
            width: 20,
            height: 20,
            borderRadius: 3,
            border: "none",
            background: "transparent",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "rgba(255,255,255,0.5)",
            flexShrink: 0,
            marginLeft: 8,
          }}
          onMouseEnter={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.background = "rgba(255,80,80,0.25)";
            btn.style.color = "#ff6b6b";
          }}
          onMouseLeave={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.background = "transparent";
            btn.style.color = "rgba(255,255,255,0.5)";
          }}
        >
          <X size={11} strokeWidth={2.5} />
        </button>
      </div>

      {/* Content area — empty for now */}
      <div style={{ flex: 1, overflow: "auto", background: "#ffffff" }} />
    </div>
  );
}
