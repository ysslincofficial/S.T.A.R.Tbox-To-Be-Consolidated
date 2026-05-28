import { useState } from "react";
import { Plus, X, Eye, EyeOff, KeyRound } from "lucide-react";

interface ApiKeyEntry {
  id: string;
  name: string;
  key: string;
  visible: boolean;
}

const input: React.CSSProperties = {
  flex: 1, height: 30, border: "1px solid #e0e0e0", borderRadius: 3,
  padding: "0 9px", fontSize: 12, color: "#111111", background: "#ffffff", outline: "none",
};

const btn: React.CSSProperties = {
  height: 30, paddingInline: 12, border: "1px solid #111111",
  borderRadius: 3, background: "#111111", color: "#ffffff",
  fontSize: 11, fontWeight: 600, cursor: "pointer", display: "flex",
  alignItems: "center", gap: 5, flexShrink: 0,
};

function mask(key: string) {
  if (key.length <= 8) return "•".repeat(key.length);
  return key.slice(0, 4) + "•".repeat(key.length - 8) + key.slice(-4);
}

export function ApiKeysCard() {
  const [entries, setEntries] = useState<ApiKeyEntry[]>([]);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [showInput, setShowInput] = useState(false);

  function add() {
    if (!name.trim() || !key.trim()) return;
    setEntries((p) => [...p, { id: Date.now().toString(), name: name.trim(), key: key.trim(), visible: false }]);
    setName(""); setKey("");
  }

  function remove(id: string) {
    setEntries((p) => p.filter((e) => e.id !== id));
  }

  function toggleVisible(id: string) {
    setEntries((p) => p.map((e) => e.id === id ? { ...e, visible: !e.visible } : e));
  }

  return (
    <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <p style={{ margin: 0, fontSize: 11, color: "#888888", lineHeight: 1.5 }}>
        Store API keys for any service. Keys are kept locally in this session.
      </p>

      {entries.map((e) => (
        <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", border: "1px solid #eeeeee", borderRadius: 3, background: "#fafafa" }}>
          <KeyRound size={11} strokeWidth={2} style={{ color: "#aaaaaa", flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#111111" }}>{e.name}</div>
            <div style={{ fontSize: 11, color: "#888888", fontFamily: "monospace", letterSpacing: "0.04em" }}>
              {e.visible ? e.key : mask(e.key)}
            </div>
          </div>
          <button onClick={() => toggleVisible(e.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#cccccc", padding: 2, display: "flex" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#555555")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#cccccc")}>
            {e.visible ? <EyeOff size={12} /> : <Eye size={12} />}
          </button>
          <button onClick={() => remove(e.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#cccccc", padding: 0, display: "flex" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#cc3333")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#cccccc")}>
            <X size={11} strokeWidth={2.5} />
          </button>
        </div>
      ))}

      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name (e.g. OpenAI)" style={input} />
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input
            value={key} onChange={(e) => setKey(e.target.value)} placeholder="Paste API key…"
            type={showInput ? "text" : "password"} style={input}
            onKeyDown={(e) => { if (e.key === "Enter") add(); }}
          />
          <button onClick={() => setShowInput((v) => !v)} style={{ ...btn, background: "transparent", border: "1px solid #e0e0e0", color: "#888888" }}>
            {showInput ? <EyeOff size={12} /> : <Eye size={12} />}
          </button>
          <button onClick={add} style={btn}>
            <Plus size={11} strokeWidth={2.5} /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
