import { useState, useCallback, useRef, useEffect } from "react";
import { PANELS, type PanelId } from "@/types/workspace";
import { TileWindow } from "@/components/TileWindow";
import { LayoutGrid, Sparkles, Search, MapPin, X, Navigation, Loader2 } from "lucide-react";

export default function App() {
  const [openPanels, setOpenPanels] = useState<PanelId[]>([]);
  const [selectedPanel, setSelectedPanel] = useState<PanelId | null>(null);

  // Search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Location state
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationValue, setLocationValue] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [detectingLocation, setDetectingLocation] = useState(false);
  const locationRef = useRef<HTMLDivElement>(null);

  // Submit state
  const [submitting, setSubmitting] = useState(false);

  // Close location dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (locationRef.current && !locationRef.current.contains(e.target as Node)) {
        setLocationOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Focus search input when opened
  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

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

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await fetch("/api/analyze/ai", { method: "POST" });
    } catch (_) {}
    setSubmitting(false);
  };

  const handleAutoDetect = () => {
    if (!navigator.geolocation) return;
    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await res.json();
          const label =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.address?.county ||
            `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          setLocationValue(label);
          setLocationInput(label);
        } catch {
          setLocationValue(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          setLocationInput(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        }
        setDetectingLocation(false);
        setLocationOpen(false);
      },
      () => setDetectingLocation(false)
    );
  };

  const handleLocationConfirm = () => {
    setLocationValue(locationInput.trim());
    setLocationOpen(false);
  };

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
      {/* ── Circles: floating on white ── */}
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

      {/* ── Workspace window ── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          border: "1px solid #c8c8c8",
          borderRadius: 6,
          boxShadow: "0 8px 40px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.08)",
          overflow: "visible",
          background: "#ffffff",
          minHeight: 0,
          position: "relative",
        }}
      >
        {/* Title bar */}
        <div
          style={{
            height: 40,
            flexShrink: 0,
            background: "#ffffff",
            borderBottom: "1px solid #e0e0e0",
            display: "flex",
            alignItems: "center",
            paddingInline: 12,
            gap: 8,
            borderRadius: "6px 6px 0 0",
            overflow: "visible",
          }}
        >
          {/* Left: label */}
          <LayoutGrid size={13} color="#888888" strokeWidth={1.8} />
          <span
            style={{ fontSize: 12, fontWeight: 500, color: "#555555", letterSpacing: "0.01em" }}
          >
            Workspace
          </span>

          {/* Right: controls */}
          <div
            style={{
              marginLeft: "auto",
              display: "flex",
              alignItems: "center",
              gap: 6,
              position: "relative",
            }}
          >
            {/* ── Submit ── */}
            <button
              onClick={handleSubmit}
              disabled={submitting}
              title="Submit for AI report"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                height: 28,
                paddingInline: 10,
                background: submitting ? "#f0f0f0" : "#111111",
                color: submitting ? "#999999" : "#ffffff",
                border: "none",
                borderRadius: 4,
                cursor: submitting ? "default" : "pointer",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.04em",
                transition: "background 0.15s",
              }}
            >
              {submitting ? (
                <Loader2 size={12} strokeWidth={2} style={{ animation: "spin 1s linear infinite" }} />
              ) : (
                <Sparkles size={12} strokeWidth={2} />
              )}
              Submit
            </button>

            {/* ── Search ── */}
            <div style={{ display: "flex", alignItems: "center" }}>
              {searchOpen ? (
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      height: 28,
                      paddingInline: 8,
                      border: "1px solid #d0d0d0",
                      borderRadius: 4,
                      background: "#ffffff",
                    }}
                  >
                    <Search size={12} color="#888888" strokeWidth={2} />
                    <input
                      ref={searchInputRef}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search inventory…"
                      style={{
                        border: "none",
                        outline: "none",
                        fontSize: 12,
                        color: "#111111",
                        background: "transparent",
                        width: 160,
                      }}
                    />
                  </div>
                  <button
                    onClick={() => { setSearchOpen(false); setSearchQuery(""); }}
                    style={{
                      width: 24,
                      height: 24,
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#999999",
                      borderRadius: 3,
                    }}
                  >
                    <X size={12} strokeWidth={2.5} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  title="Search inventory"
                  style={{
                    width: 28,
                    height: 28,
                    border: "1px solid #e0e0e0",
                    background: "#ffffff",
                    borderRadius: 4,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#555555",
                  }}
                >
                  <Search size={13} strokeWidth={2} />
                </button>
              )}
            </div>

            {/* ── Location ── */}
            <div ref={locationRef} style={{ position: "relative" }}>
              <button
                onClick={() => setLocationOpen((o) => !o)}
                title="Set location"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  height: 28,
                  paddingInline: locationValue ? 8 : 7,
                  border: "1px solid #e0e0e0",
                  background: locationOpen ? "#f5f5f5" : "#ffffff",
                  borderRadius: 4,
                  cursor: "pointer",
                  fontSize: 11,
                  color: locationValue ? "#111111" : "#888888",
                  maxWidth: 140,
                  overflow: "hidden",
                }}
              >
                <MapPin size={12} strokeWidth={2} color={locationValue ? "#111111" : "#888888"} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {locationValue || "Location"}
                </span>
              </button>

              {locationOpen && (
                <div
                  style={{
                    position: "absolute",
                    top: "calc(100% + 6px)",
                    right: 0,
                    width: 240,
                    background: "#ffffff",
                    border: "1px solid #d0d0d0",
                    borderRadius: 6,
                    boxShadow: "0 6px 24px rgba(0,0,0,0.12)",
                    padding: 12,
                    zIndex: 100,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  {/* Auto-detect */}
                  <button
                    onClick={handleAutoDetect}
                    disabled={detectingLocation}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 10px",
                      border: "1px solid #e0e0e0",
                      borderRadius: 4,
                      background: "#fafafa",
                      cursor: detectingLocation ? "default" : "pointer",
                      fontSize: 12,
                      color: "#333333",
                      textAlign: "left",
                    }}
                  >
                    {detectingLocation ? (
                      <Loader2 size={13} strokeWidth={2} style={{ animation: "spin 1s linear infinite", flexShrink: 0 }} />
                    ) : (
                      <Navigation size={13} strokeWidth={2} style={{ flexShrink: 0 }} />
                    )}
                    {detectingLocation ? "Detecting…" : "Auto-detect my location"}
                  </button>

                  {/* Manual entry */}
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleLocationConfirm()}
                      placeholder="City, country…"
                      style={{
                        flex: 1,
                        height: 30,
                        paddingInline: 8,
                        border: "1px solid #d8d8d8",
                        borderRadius: 4,
                        fontSize: 12,
                        outline: "none",
                        color: "#111111",
                      }}
                    />
                    <button
                      onClick={handleLocationConfirm}
                      style={{
                        height: 30,
                        paddingInline: 10,
                        background: "#111111",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Set
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content area */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "row",
            gap: 8,
            padding: 8,
            background: "#ffffff",
            overflow: "hidden",
            borderRadius: "0 0 6px 6px",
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
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#d0d0d0" strokeWidth="1.5">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
              <span style={{ fontSize: 12, color: "#cccccc" }}>Open a panel to get started</span>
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

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
