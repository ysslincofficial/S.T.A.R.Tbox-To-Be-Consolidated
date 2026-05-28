import { useState, useCallback } from "react";
import { PANELS, type PanelId } from "@/types/workspace";
import { TileWindow } from "@/components/TileWindow";
import { LayoutGrid } from "lucide-react";

export default function App() {
  const [openPanels, setOpenPanels] = useState<PanelId[]>([]);
  const [selectedPanel, setSelectedPanel] = useState<PanelId | null>(null);

  const handleLaunch = useCallback(
    (id: PanelId) => {
      if (openPanels.includes(id)) {
        setSelectedPanel(id);
      } else {
        setOpenPanels((prev) => [...prev, id]);
        setSelectedPanel(id);
      }
    },
    [openPanels]
  );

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
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        width: "100vw",
        background: "#ffffff",
        overflow: "hidden",
        fontFamily: "Inter, system-ui, sans-serif",
        padding: "20px 24px 24px",
        boxSizing: "border-box",
        gap: 20,
      }}
    >
      {/* ── Circles: floating on white, no bar behind them ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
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
                gap: 7,
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
              }}
            >
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: "50%",
                  background: "#111111",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: isOpen
                    ? "0 0 0 2px #ffffff, 0 0 0 4px #111111"
                    : "0 2px 6px rgba(0,0,0,0.20)",
                  transition: "box-shadow 0.15s ease",
                }}
              >
                <Icon size={19} color="#ffffff" strokeWidth={1.75} />
              </div>
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: isOpen ? "#111111" : "#999999",
                  whiteSpace: "nowrap",
                  transition: "color 0.15s ease",
                }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Workspace: an OS-style window sitting on white ── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          border: "1px solid #c8c8c8",
          borderRadius: 6,
          boxShadow: "0 8px 40px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.08)",
          overflow: "hidden",
          background: "#ffffff",
          minHeight: 0,
        }}
      >
        {/* Window title bar */}
        <div
          style={{
            height: 36,
            flexShrink: 0,
            background: "#ffffff",
            borderBottom: "1px solid #e0e0e0",
            display: "flex",
            alignItems: "center",
            paddingInline: 12,
            gap: 8,
          }}
        >
          <LayoutGrid size={13} color="#888888" strokeWidth={1.8} />
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: "#555555",
              letterSpacing: "0.01em",
            }}
          >
            Workspace
          </span>
        </div>

        {/* Window content area */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "row",
            gap: 8,
            padding: 8,
            background: "#ffffff",
            overflow: "hidden",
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
                gap: 10,
                userSelect: "none",
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#d0d0d0"
                strokeWidth="1.5"
              >
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
              <span style={{ fontSize: 12, color: "#cccccc" }}>
                Open a panel to get started
              </span>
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
    </div>
  );
}
