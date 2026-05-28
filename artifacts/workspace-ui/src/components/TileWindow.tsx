import { useEffect, useRef, useState } from "react";
import { X, ChevronDown, ChevronRight } from "lucide-react";
import type { PanelConfig } from "@/types/workspace";
import { UrlScraperCard } from "@/cards/UrlScraperCard";
import { ApiKeysCard } from "@/cards/ApiKeysCard";
import { DatabaseCard } from "@/cards/DatabaseCard";
import { NotesCard } from "@/cards/NotesCard";
import { FileUploaderCard } from "@/cards/FileUploaderCard";
import { InventoryWindow } from "@/windows/InventoryWindow";

const CARD_CONTENT: Record<string, React.ComponentType> = {
  "integrations:url-scraper": UrlScraperCard,
  "integrations:api-keys":    ApiKeysCard,
  "integrations:database":    DatabaseCard,
  "brainstorm:notes":         NotesCard,
  "brainstorm:file-upload":   FileUploaderCard,
};

interface TileWindowProps {
  panel: PanelConfig;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}

export function TileWindow({ panel, isSelected, onSelect, onClose }: TileWindowProps) {
  const { label, Icon, cards, id: panelId } = panel;
  const isInventory = panelId === "inventory";

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [openCards, setOpenCards] = useState<Set<string>>(new Set());
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const dropdownRef = useRef<HTMLDivElement>(null);

  const allSelected = cards.length > 0 && cards.every((c) => openCards.has(c.id));

  function toggleCard(id: string) {
    setOpenCards((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setExpandedCards((e) => { const ne = new Set(e); ne.delete(id); return ne; });
      } else {
        next.add(id);
        setExpandedCards((e) => new Set([...e, id]));
      }
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) {
      setOpenCards(new Set());
      setExpandedCards(new Set());
    } else {
      const all = new Set(cards.map((c) => c.id));
      setOpenCards(all);
      setExpandedCards(all);
    }
  }

  function closeCard(id: string) {
    setOpenCards((prev) => { const n = new Set(prev); n.delete(id); return n; });
    setExpandedCards((prev) => { const n = new Set(prev); n.delete(id); return n; });
  }

  function toggleExpand(id: string) {
    setExpandedCards((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  useEffect(() => {
    if (!dropdownOpen) return;
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [dropdownOpen]);

  const visibleCards = cards.filter((c) => openCards.has(c.id));

  return (
    <div
      style={{
        flex: 1, minWidth: 0, height: "100%",
        display: "flex", flexDirection: "column",
        border: isSelected ? "1px solid #888888" : "1px solid #cccccc",
        borderRadius: 5,
        boxShadow: isSelected
          ? "0 4px 16px rgba(0,0,0,0.13), 0 1px 4px rgba(0,0,0,0.09)"
          : "0 2px 8px rgba(0,0,0,0.07), 0 1px 3px rgba(0,0,0,0.05)",
        overflow: "visible",
        background: "#ffffff",
        cursor: "default",
        transition: "border-color 0.12s, box-shadow 0.12s",
        position: "relative",
      }}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
    >
      {/* ── Title bar ── */}
      <div style={{
        height: 36, flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        paddingInline: 10,
        background: "#ffffff",
        borderBottom: "1px solid #e8e8e8",
        borderRadius: "5px 5px 0 0",
        position: "relative", zIndex: 10,
      }}>
        {/* Left: icon + label */}
        <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0, flex: 1 }}>
          <Icon size={13} strokeWidth={1.8} style={{ color: "#111111", flexShrink: 0 }} />
          <span style={{
            fontSize: 11, fontWeight: 700, letterSpacing: "0.055em",
            textTransform: "uppercase", color: "#111111",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {label}
          </span>
        </div>

        {/* Right: cards dropdown (not for inventory) + close */}
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
          {!isInventory && (
            <div ref={dropdownRef} style={{ position: "relative" }}>
              <button
                onClick={(e) => { e.stopPropagation(); setDropdownOpen((v) => !v); }}
                style={{
                  height: 22, paddingInline: 8, borderRadius: 3,
                  border: "1px solid #111111", background: "#111111",
                  cursor: "pointer", display: "flex", alignItems: "center", gap: 4,
                  color: "#ffffff", fontSize: 10, fontWeight: 600, letterSpacing: "0.04em",
                }}
              >
                <span>Cards</span>
                <ChevronDown size={9} strokeWidth={2.5} style={{ transform: dropdownOpen ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
              </button>

              {dropdownOpen && (
                <div
                  style={{
                    position: "absolute", top: "calc(100% + 4px)", right: 0,
                    background: "#ffffff", border: "1px solid #e0e0e0",
                    borderRadius: 5, boxShadow: "0 6px 20px rgba(0,0,0,0.12)",
                    minWidth: 170, zIndex: 1000, overflow: "hidden",
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <label style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "8px 12px", cursor: "pointer",
                    borderBottom: "1px solid #f0f0f0",
                    background: allSelected ? "#f7f7f7" : "#ffffff",
                    fontWeight: 700, fontSize: 11,
                    letterSpacing: "0.05em", textTransform: "uppercase", color: "#111111",
                  }}>
                    <input type="checkbox" checked={allSelected} onChange={toggleAll}
                      style={{ accentColor: "#111111", width: 13, height: 13, cursor: "pointer", flexShrink: 0 }} />
                    Select All
                  </label>

                  {cards.map((card) => (
                    <label
                      key={card.id}
                      style={{
                        display: "flex", alignItems: "center", gap: 8,
                        padding: "7px 12px", cursor: "pointer",
                        background: openCards.has(card.id) ? "#f9f9f9" : "#ffffff",
                        fontSize: 12, color: "#333333",
                        borderBottom: "1px solid #f5f5f5",
                      }}
                      onMouseEnter={(e) => { if (!openCards.has(card.id)) (e.currentTarget as HTMLElement).style.background = "#f5f5f5"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = openCards.has(card.id) ? "#f9f9f9" : "#ffffff"; }}
                    >
                      <input type="checkbox" checked={openCards.has(card.id)} onChange={() => toggleCard(card.id)}
                        style={{ accentColor: "#111111", width: 13, height: 13, cursor: "pointer", flexShrink: 0 }} />
                      {card.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            style={{
              width: 20, height: 20, borderRadius: 3, border: "none",
              background: "transparent", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#aaaaaa", transition: "background 0.1s, color 0.1s",
            }}
            onMouseEnter={(e) => { const b = e.currentTarget as HTMLButtonElement; b.style.background = "#ffeeee"; b.style.color = "#cc3333"; }}
            onMouseLeave={(e) => { const b = e.currentTarget as HTMLButtonElement; b.style.background = "transparent"; b.style.color = "#aaaaaa"; }}
          >
            <X size={11} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* ── Content area ── */}
      <div style={{ flex: 1, overflow: "hidden", background: "#ffffff", borderRadius: "0 0 5px 5px" }}>

        {/* Inventory: special sortable list */}
        {isInventory && <InventoryWindow />}

        {/* All other panels: accordion cards */}
        {!isInventory && (
          <div style={{ height: "100%", overflowY: "auto", padding: visibleCards.length > 0 ? 8 : 0 }}>
            {visibleCards.length === 0 ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#dddddd", fontSize: 11 }}>
                Use Cards to add panels
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {visibleCards.map((card) => {
                  const expanded = expandedCards.has(card.id);
                  const ContentComponent = CARD_CONTENT[`${panelId}:${card.id}`];
                  return (
                    <div key={card.id} style={{ border: "1px solid #e8e8e8", borderRadius: 4, background: "#ffffff", overflow: "hidden" }}>
                      <div
                        style={{
                          display: "flex", alignItems: "center",
                          padding: "7px 8px", gap: 6,
                          background: "#ffffff",
                          borderBottom: expanded ? "1px solid #f0f0f0" : "none",
                          cursor: "pointer", userSelect: "none",
                        }}
                        onClick={() => toggleExpand(card.id)}
                      >
                        <span style={{ color: "#aaaaaa", flexShrink: 0, display: "flex", alignItems: "center" }}>
                          {expanded ? <ChevronDown size={13} strokeWidth={2} /> : <ChevronRight size={13} strokeWidth={2} />}
                        </span>
                        <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: "#111111", letterSpacing: "0.02em" }}>
                          {card.label}
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); closeCard(card.id); }}
                          style={{
                            width: 18, height: 18, borderRadius: 3, border: "none",
                            background: "transparent", cursor: "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            color: "#cccccc", flexShrink: 0, transition: "background 0.1s, color 0.1s",
                          }}
                          onMouseEnter={(e) => { const b = e.currentTarget as HTMLButtonElement; b.style.background = "#ffeeee"; b.style.color = "#cc3333"; }}
                          onMouseLeave={(e) => { const b = e.currentTarget as HTMLButtonElement; b.style.background = "transparent"; b.style.color = "#cccccc"; }}
                        >
                          <X size={9} strokeWidth={2.5} />
                        </button>
                      </div>
                      {expanded && (
                        <div style={{ background: "#ffffff" }}>
                          {ContentComponent ? <ContentComponent /> : <div style={{ padding: "10px 12px", minHeight: 48 }} />}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
