import { useState, useEffect, useMemo } from "react";
import { Loader2, FileText, Link, Database, Lightbulb, Network, Globe, File } from "lucide-react";

type SortKey = "alpha" | "date" | "subject";

interface InventoryItem {
  id: string;
  collection: string;
  title: string;
  type: string;
  createdAt: string;
  indexedAt: string;
  termCount: number;
  item: Record<string, unknown> | null;
}

const COLLECTION_DOT: Record<string, string> = {
  brainstorm: "#4a90e2",
  integrations: "#4caf50",
  "cultural-frameworks": "#ff9800",
  ecosystem: "#e91e63",
  recommendations: "#9c27b0",
};

const COLLECTION_LABEL: Record<string, string> = {
  brainstorm: "Brainstorm",
  integrations: "Integration",
  "cultural-frameworks": "Framework",
  ecosystem: "Ecosystem",
  recommendations: "Recommendation",
};

function CollectionDot({ collection }: { collection: string }) {
  return (
    <span style={{
      display: "inline-block", width: 7, height: 7, borderRadius: "50%", flexShrink: 0,
      background: COLLECTION_DOT[collection] ?? "#cccccc",
    }} />
  );
}

function TypeIcon({ type }: { type: string }) {
  const s = { size: 11, strokeWidth: 1.8 };
  if (type === "url") return <Link {...s} style={{ color: "#4a90e2" }} />;
  if (type === "rss") return <FileText {...s} style={{ color: "#ff9800" }} />;
  if (type === "database") return <Database {...s} style={{ color: "#4caf50" }} />;
  if (type === "doc") return <Lightbulb {...s} style={{ color: "#9c27b0" }} />;
  if (type === "ecosystem") return <Network {...s} style={{ color: "#e91e63" }} />;
  if (type === "regional" || type === "global") return <Globe {...s} style={{ color: "#00bcd4" }} />;
  return <File {...s} style={{ color: "#aaaaaa" }} />;
}

export function InventoryWindow() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("date");
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    setLoading(true);
    fetch("/api/inventory/items?limit=100")
      .then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); })
      .then((d) => { setItems(d.items ?? []); setTotal(d.total ?? 0); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, []);

  const collections = useMemo(() => {
    const seen = new Set<string>();
    items.forEach((i) => seen.add(i.collection));
    return ["all", ...Array.from(seen)];
  }, [items]);

  const sorted = useMemo(() => {
    let list = filter === "all" ? items : items.filter((i) => i.collection === filter);
    if (sort === "alpha") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === "date") {
      list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sort === "subject") {
      list = [...list].sort((a, b) => {
        const ca = a.collection.localeCompare(b.collection);
        return ca !== 0 ? ca : a.type.localeCompare(b.type);
      });
    }
    return list;
  }, [items, sort, filter]);

  const SortBtn = ({ k, label }: { k: SortKey; label: string }) => (
    <button
      onClick={() => setSort(k)}
      style={{
        height: 24, paddingInline: 9, borderRadius: 3,
        border: sort === k ? "1px solid #111111" : "1px solid #e0e0e0",
        background: sort === k ? "#111111" : "#ffffff",
        color: sort === k ? "#ffffff" : "#555555",
        fontSize: 10, fontWeight: 600, letterSpacing: "0.04em",
        cursor: "pointer", transition: "all 0.1s",
      }}
    >
      {label}
    </button>
  );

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

      {/* ── Toolbar ── */}
      <div style={{
        flexShrink: 0, padding: "7px 10px",
        borderBottom: "1px solid #f0f0f0",
        display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap",
        background: "#fafafa",
      }}>
        <span style={{ fontSize: 9, fontWeight: 700, color: "#aaaaaa", letterSpacing: "0.07em", textTransform: "uppercase", marginRight: 1 }}>Sort</span>
        <SortBtn k="alpha" label="A – Z" />
        <SortBtn k="date" label="Date" />
        <SortBtn k="subject" label="Subject" />

        <div style={{ width: 1, height: 14, background: "#e8e8e8", marginInline: 3 }} />

        <span style={{ fontSize: 9, fontWeight: 700, color: "#aaaaaa", letterSpacing: "0.07em", textTransform: "uppercase", marginRight: 1 }}>Filter</span>
        {collections.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            style={{
              height: 24, paddingInline: 8, borderRadius: 3,
              border: filter === c ? "1px solid #111111" : "1px solid #e8e8e8",
              background: filter === c ? "#111111" : "#ffffff",
              color: filter === c ? "#ffffff" : "#777777",
              fontSize: 10, fontWeight: 500, cursor: "pointer", transition: "all 0.1s",
            }}
          >
            {c === "all" ? `All (${total})` : (COLLECTION_LABEL[c] ?? c)}
          </button>
        ))}
      </div>

      {/* ── Item list ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "6px 8px" }}>
        {sorted.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", fontSize: 11, color: "#cccccc" }}>
            No items
          </div>
        ) : (
          sorted.map((item, i) => {
            const prev = sorted[i - 1];
            const showGroup = sort === "subject" && (
              i === 0 || prev.collection !== item.collection || prev.type !== item.type
            );
            return (
              <div key={item.id}>
                {showGroup && (
                  <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#aaaaaa", padding: "10px 4px 4px" }}>
                    {COLLECTION_LABEL[item.collection] ?? item.collection} · {item.type}
                  </div>
                )}
                <div
                  style={{
                    display: "flex", alignItems: "center", gap: 7,
                    padding: "6px 8px", borderRadius: 3, marginBottom: 2,
                    background: "#ffffff", border: "1px solid #f0f0f0",
                    transition: "border-color 0.1s",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "#d0d0d0"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "#f0f0f0"; }}
                >
                  <CollectionDot collection={item.collection} />
                  <TypeIcon type={item.type} />
                  <span style={{ flex: 1, fontSize: 12, color: "#111111", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.title}
                  </span>
                  <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "#cccccc", flexShrink: 0 }}>
                    {item.type}
                  </span>
                  <span style={{ fontSize: 10, color: "#cccccc", flexShrink: 0 }}>
                    {new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
