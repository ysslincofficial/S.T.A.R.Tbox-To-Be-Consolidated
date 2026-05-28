import { useState, useCallback } from "react";
import { PANELS, type PanelId } from "@/types/workspace";
import { TileWindow } from "@/components/TileWindow";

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
      }}
    >
      {/* ── Top bar: white background, independent black circles ── */}
      <div
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e5e5e5",
          padding: "14px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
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
                gap: 6,
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
              }}
            >
              {/* The solid black circle */}
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: "#111111",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: isOpen
                    ? "0 0 0 3px #111111, 0 0 0 5px #ffffff, 0 0 0 7px #111111"
                    : "0 1px 4px rgba(0,0,0,0.18)",
                  transition: "box-shadow 0.15s ease",
                  flexShrink: 0,
                }}
              >
                <Icon size={18} color="#ffffff" strokeWidth={1.8} />
              </div>
              {/* Label */}
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 600,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: isOpen ? "#111111" : "#888888",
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

      {/* ── Workspace: independent white area ── */}
      <div
        style={{
          flex: 1,
          background: "#f0f0f0",
          padding: 16,
          overflow: "hidden",
        }}
        onClick={() => setSelectedPanel(null)}
      >
        {/* The actual workspace container */}
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "#ffffff",
            border: "1px solid #d8d8d8",
            borderRadius: 6,
            overflow: "hidden",
            display: "flex",
            flexDirection: "row",
            boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
          }}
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
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#cccccc"
                strokeWidth="1.5"
              >
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
              <span style={{ fontSize: 13, color: "#bbbbbb" }}>
                Open a panel to get started
              </span>
            </div>
          ) : (
            openPanels.map((id, idx) => {
              const panel = PANELS.find((p) => p.id === id)!;
              return (
                <TileWindow
                  key={id}
                  panel={panel}
                  isSelected={selectedPanel === id}
                  isLast={idx === openPanels.length - 1}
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
