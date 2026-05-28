import { useState, useCallback } from "react";
import { PANELS, type PanelId } from "@/types/workspace";
import { TileWindow } from "@/components/TileWindow";

export default function App() {
  const [openPanels, setOpenPanels] = useState<PanelId[]>([]);
  const [selectedPanel, setSelectedPanel] = useState<PanelId | null>(null);

  const handleLaunch = useCallback((id: PanelId) => {
    if (openPanels.includes(id)) {
      setSelectedPanel(id);
    } else {
      setOpenPanels((prev) => [...prev, id]);
      setSelectedPanel(id);
    }
  }, [openPanels]);

  const handleClose = useCallback((id: PanelId) => {
    setOpenPanels((prev) => {
      const next = prev.filter((p) => p !== id);
      setSelectedPanel((sel) => {
        if (sel === id) return next[next.length - 1] ?? null;
        return sel;
      });
      return next;
    });
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", width: "100vw", background: "#fff", overflow: "hidden" }}>
      {/* Top Bar */}
      <div
        style={{
          height: 72,
          background: "hsl(220 20% 8%)",
          borderBottom: "1px solid hsl(220 15% 16%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          paddingInline: 16,
          flexShrink: 0,
        }}
      >
        {PANELS.map(({ id, label, Icon }) => {
          const isOpen = openPanels.includes(id);
          return (
            <button
              key={id}
              onClick={() => handleLaunch(id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 5,
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "4px 6px",
                borderRadius: 6,
              }}
              title={label}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: isOpen ? "hsl(0 0% 100%)" : "hsl(220 20% 8%)",
                  border: isOpen
                    ? "2px solid hsl(217 91% 60%)"
                    : "2px solid hsl(220 10% 32%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.15s ease",
                  boxShadow: isOpen ? "0 0 0 3px hsl(217 91% 60% / 0.2)" : "none",
                }}
              >
                <Icon
                  size={16}
                  color={isOpen ? "hsl(220 20% 8%)" : "hsl(0 0% 75%)"}
                  strokeWidth={1.8}
                />
              </div>
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 500,
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                  color: isOpen ? "hsl(0 0% 95%)" : "hsl(220 10% 50%)",
                  whiteSpace: "nowrap",
                  lineHeight: 1,
                  transition: "color 0.15s ease",
                }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Workspace */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "row",
          overflow: "hidden",
          background: openPanels.length === 0 ? "hsl(220 14% 96%)" : "hsl(220 14% 90%)",
        }}
        onClick={() => setSelectedPanel(null)}
      >
        {openPanels.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              userSelect: "none",
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "hsl(220 14% 88%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="hsl(220 10% 55%)" strokeWidth="1.5">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
            </div>
            <p style={{ fontSize: 13, color: "hsl(220 10% 55%)", margin: 0 }}>
              Select a panel above to open it
            </p>
          </div>
        ) : (
          openPanels.map((id) => {
            const panel = PANELS.find((p) => p.id === id)!;
            return (
              <TileWindow
                key={id}
                panel={panel}
                isSelected={selectedPanel === id}
                onSelect={() => setSelectedPanel(id)}
                onClose={() => handleClose(id)}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
