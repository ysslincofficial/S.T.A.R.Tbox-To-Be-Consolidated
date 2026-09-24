import { useState, useEffect, useMemo } from "react";
import { Loader2 } from "lucide-react";

type SortKey = "alpha" | "date" | "subject";

interface InventoryItem {
  id: string;
  collection: string;
  title: string;
  type: string;
  createdAt: string;
  item?: {
    id?: string;
    filePath?: string | null;
    type?: string;
    title?: string;
  } | null;
}

const COLLECTION_LABEL: Record<string, string> = {
  brainstorm: "Brainstorm",
  integrations: "Integration",
  "cultural-frameworks": "Framework",
  ecosystem: "Ecosystem",
  recommendations: "Recommendation",
};

function canOpenInBrowser(type: string): boolean {
  return ["image", "pdf", "text", "doc", "audio", "video"].includes(type);
}

export function InventoryWindow() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("date");

  useEffect(() => {
    setLoading(true);
    fetch("/api/inventory/items?limit=100")
      .then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); })
      .then((d) => { setItems(d.items ?? []); setTotal(d.total ?? 0); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, []);

  const sorted = useMemo(() => {
    if (sort === "alpha") return [...items].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "date") return [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (sort === "subject") return [...items].sort((a, b) => {
      const c = a.collection.localeCompare(b.collection);
      return c !== 0 ? c : a.type.localeCompare(b.type);
    });
    return items;
  }, [items, sort]);

  const openItem = (item: InventoryItem) => {
    if (item.collection !== "brainstorm") return;
    const type = item.item?.type ?? item.type;
    if (!canOpenInBrowser(type)) return;
    const itemId = item.item?.id ?? item.id;
    window.open(`/api/files/${itemId}`, "_blank", "noopener,noreferrer");
  };

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", gap: 8, color: "#bbbbbb" }}>
      <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />
      <span style={{ fontSize: 11 }}>Loading…</span>
    </div>
  );

  if (error) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", fontSize: 11, color: "#e57373" }}>
      Error: {error}
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <div style={{
        flexShrink: 0, padding: "7px 10px",
        borderBottom: "1px solid #f0f0f0",
        display: "flex", alignItems: "center", gap: 8,
        background: "#fafafa",
      }}>
        <span style={{ fontSize: 10, color: "#aaaaaa", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>
          Sort
        </span>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          style={{
            height: 26, paddingInline: 8, borderRadius: 3,
            border: "1px solid #e0e0e0", background: "#ffffff",
            fontSize: 11, color: "#111111", cursor: "pointer",
            outline: "none", appearance: "auto",
          }}
        >
          <option value="alpha">A – Z</option>
          <option value="date">Date</option>
          <option value="subject">Subject</option>
        </select>
        <span style={{ marginLeft: "auto", fontSize: 10, color: "#cccccc" }}>{total} items</span>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "6px 8px" }}>
        {sorted.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", fontSize: 11, color: "#cccccc" }}>
            No items
          </div>
        ) : (
          sorted.map((item, i) => {
            const prev = sorted[i - 1];
            const showGroup = sort === "subject" && (i === 0 || prev.collection !== item.collection);
            const canOpen = item.collection === "brainstorm" && canOpenInBrowser(item.item?.type ?? item.type);
            return (
              <div key={item.id}>
                {showGroup && (
                  <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#bbbbbb", padding: "10px 4px 3px" }}>
                    {COLLECTION_LABEL[item.collection] ?? item.collection}
                  </div>
                )}
                <div
                  onClick={() => canOpen && openItem(item)}
                  style={{
                    padding: "6px 8px", borderRadius: 3, marginBottom: 2,
                    background: canOpen ? "#f8f8f8" : "#ffffff", border: "1px solid #f0f0f0",
                    fontSize: 12, color: "#111111",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    transition: "border-color 0.1s",
                    cursor: canOpen ? "pointer" : "default",
                  }}
                  onMouseEnter={(e) => { if (canOpen) (e.currentTarget as HTMLDivElement).style.borderColor = "#d0d0d0"; }}
                  onMouseLeave={(e) => { if (canOpen) (e.currentTarget as HTMLDivElement).style.borderColor = "#f0f0f0"; }}
                  title={canOpen ? "Open file" : undefined}
                >
                  {item.title}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
