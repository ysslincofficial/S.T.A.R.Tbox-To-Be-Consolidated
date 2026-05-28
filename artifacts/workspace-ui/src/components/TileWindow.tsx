import { X } from "lucide-react";
import type { PanelConfig } from "@/types/workspace";
import { IdentityPanel } from "@/panels/IdentityPanel";
import { CulturalFrameworksPanel } from "@/panels/CulturalFrameworksPanel";
import { IntegrationsPanel } from "@/panels/IntegrationsPanel";
import { BrainstormPanel } from "@/panels/BrainstormPanel";
import { EcosystemPanel } from "@/panels/EcosystemPanel";
import { RecommendationsPanel } from "@/panels/RecommendationsPanel";
import { DesignPanel } from "@/panels/DesignPanel";
import { InventoryPanel } from "@/panels/InventoryPanel";

const PANEL_CONTENT: Record<string, React.ComponentType> = {
  "identity": IdentityPanel,
  "cultural-frameworks": CulturalFrameworksPanel,
  "integrations": IntegrationsPanel,
  "brainstorm": BrainstormPanel,
  "ecosystem": EcosystemPanel,
  "recommendations": RecommendationsPanel,
  "design": DesignPanel,
  "inventory": InventoryPanel,
};

interface TileWindowProps {
  panel: PanelConfig;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}

export function TileWindow({ panel, isSelected, onSelect, onClose }: TileWindowProps) {
  const { label, Icon, id } = panel;
  const Content = PANEL_CONTENT[id];

  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        border: isSelected ? "1px solid #888888" : "1px solid #c8c8c8",
        borderRadius: 5,
        boxShadow: isSelected
          ? "0 4px 16px rgba(0,0,0,0.14), 0 1px 4px rgba(0,0,0,0.10)"
          : "0 2px 8px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.06)",
        overflow: "hidden",
        background: "#ffffff",
        cursor: "default",
        transition: "border-color 0.12s, box-shadow 0.12s",
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Title bar */}
      <div
        style={{
          height: 34,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingInline: 10,
          background: "#111111",
          borderBottom: isSelected ? "2px solid #4a90e2" : "2px solid transparent",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
          <Icon size={12} strokeWidth={1.8} style={{ color: "rgba(255,255,255,0.75)", flexShrink: 0 }} />
          <span style={{
            fontSize: 11, fontWeight: 600, letterSpacing: "0.055em",
            textTransform: "uppercase", color: "#ffffff",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {label}
          </span>
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          style={{
            width: 18, height: 18, borderRadius: 3, border: "none",
            background: "transparent", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "rgba(255,255,255,0.45)", flexShrink: 0, marginLeft: 6,
            transition: "background 0.1s, color 0.1s",
          }}
          onMouseEnter={(e) => {
            const b = e.currentTarget as HTMLButtonElement;
            b.style.background = "rgba(255,60,60,0.28)";
            b.style.color = "#ff7070";
          }}
          onMouseLeave={(e) => {
            const b = e.currentTarget as HTMLButtonElement;
            b.style.background = "transparent";
            b.style.color = "rgba(255,255,255,0.45)";
          }}
        >
          <X size={10} strokeWidth={2.5} />
        </button>
      </div>

      {/* Panel content */}
      <div style={{ flex: 1, overflow: "hidden", background: "#ffffff" }}>
        {Content ? <Content /> : null}
      </div>
    </div>
  );
}
