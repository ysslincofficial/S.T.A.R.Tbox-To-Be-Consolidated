import { X } from "lucide-react";
import type { PanelConfig } from "@/types/workspace";

interface TileWindowProps {
  panel: PanelConfig;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}

export function TileWindow({ panel, isSelected, onSelect, onClose }: TileWindowProps) {
  const { label, Icon } = panel;

  return (
    <div
      className="flex flex-col h-full min-w-0"
      style={{
        flex: 1,
        borderRight: "1px solid hsl(220 13% 88%)",
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Title bar */}
      <div
        style={{
          height: 36,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingInline: 10,
          background: isSelected ? "hsl(220 20% 8%)" : "hsl(220 15% 14%)",
          borderBottom: isSelected
            ? "2px solid hsl(217 91% 60%)"
            : "2px solid transparent",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
          <Icon
            size={13}
            strokeWidth={1.8}
            style={{
              color: isSelected ? "hsl(217 91% 70%)" : "hsl(220 10% 55%)",
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.03em",
              textTransform: "uppercase",
              color: isSelected ? "hsl(0 0% 96%)" : "hsl(220 10% 60%)",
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
            borderRadius: 4,
            border: "none",
            background: "transparent",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "hsl(220 10% 50%)",
            flexShrink: 0,
            marginLeft: 6,
            transition: "background 0.1s, color 0.1s",
          }}
          onMouseEnter={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.background = "hsl(0 72% 51% / 0.2)";
            btn.style.color = "hsl(0 72% 65%)";
          }}
          onMouseLeave={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.background = "transparent";
            btn.style.color = "hsl(220 10% 50%)";
          }}
        >
          <X size={11} strokeWidth={2.5} />
        </button>
      </div>

      {/* Content area */}
      <div
        style={{
          flex: 1,
          overflow: "auto",
          background: "#ffffff",
        }}
      />
    </div>
  );
}
