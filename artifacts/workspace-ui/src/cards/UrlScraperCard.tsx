import { useState } from "react";
import { Plus, X, Link, Loader2 } from "lucide-react";

interface UrlEntry {
  id: string;
  label: string;
  url: string;
  status: "idle" | "saving" | "saved" | "error";
}

const input: React.CSSProperties = {
  flex: 1, height: 30, border: "1px solid #e0e0e0", borderRadius: 3,
  padding: "0 9px", fontSize: 12, color: "#111111", background: "#ffffff",
  outline: "none",
};

const btn: React.CSSProperties = {
  height: 30, paddingInline: 12, border: "1px solid #111111",
  borderRadius: 3, background: "#111111", color: "#ffffff",
  fontSize: 11, fontWeight: 600, cursor: "pointer", display: "flex",
  alignItems: "center", gap: 5, flexShrink: 0,
};

export function UrlScraperCard() {
  const [entries, setEntries] = useState<UrlEntry[]>([]);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");

  function add() {
    const trimmed = url.trim();
    if (!trimmed) return;
    const id = Date.now().toString();
    const entry: UrlEntry = { id, label: label.trim() || trimmed, url: trimmed, status: "saving" };
    setEntries((p) => [...p, entry]);
    setLabel(""); setUrl("");

    fetch("/api/integrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: entry.label, type: "url", url: trimmed, status: "active", tags: ["scraper"] }),
    })
      .then((r) => {
        setEntries((p) => p.map((e) => e.id === id ? { ...e, status: r.ok ? "saved" : "error" } : e));
      })
      .catch(() => setEntries((p) => p.map((e) => e.id === id ? { ...e, status: "error" } : e)));
  }

  function remove(id: string) {
    setEntries((p) => p.filter((e) => e.id !== id));
  }

  return (
    <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <p style={{ margin: 0, fontSize: 11, color: "#888888", lineHeight: 1.5 }}>
        Add website URLs. The scraper will pull data from each and route it into the system.
      </p>

      {/* Existing entries */}
      {entries.map((e) => (
        <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", border: "1px solid #eeeeee", borderRadius: 3, background: "#fafafa" }}>
          <Link size={11} strokeWidth={2} style={{ color: "#aaaaaa", flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#111111", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.label}</div>
            <div style={{ fontSize: 10, color: "#aaaaaa", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.url}</div>
          </div>
          {e.status === "saving" && <Loader2 size={12} style={{ color: "#aaaaaa", animation: "spin 1s linear infinite", flexShrink: 0 }} />}
          {e.status === "saved" && <span style={{ fontSize: 9, color: "#4caf50", fontWeight: 700, flexShrink: 0 }}>SAVED</span>}
          {e.status === "error" && <span style={{ fontSize: 9, color: "#e53935", fontWeight: 700, flexShrink: 0 }}>ERROR</span>}
          <button onClick={() => remove(e.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#cccccc", padding: 0, display: "flex", alignItems: "center" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#cc3333")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#cccccc")}>
            <X size={11} strokeWidth={2.5} />
          </button>
        </div>
      ))}

      {/* Add row */}
      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (optional)" style={input} />
        <div style={{ display: "flex", gap: 6 }}>
          <input
            value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com"
            style={input}
            onKeyDown={(e) => { if (e.key === "Enter") add(); }}
          />
          <button onClick={add} style={btn}>
            <Plus size={11} strokeWidth={2.5} /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
