import { useRef, useState } from "react";
import { Save, Loader2, RotateCcw } from "lucide-react";

export function NotesCard() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const areaRef = useRef<HTMLTextAreaElement>(null);

  function autoResize() {
    const el = areaRef.current;
    if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; }
  }

  async function save() {
    if (!text.trim()) return;
    setStatus("saving");
    try {
      const r = await fetch("/api/brainstorm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: text.trim().split("\n")[0].slice(0, 60) || "Note",
          content: text.trim(),
          type: "doc",
          tags: ["notes"],
        }),
      });
      setStatus(r.ok ? "saved" : "error");
      if (r.ok) {
        setText("");
        if (areaRef.current) areaRef.current.style.height = "auto";
      }
    } catch {
      setStatus("error");
    }
  }

  function clear() {
    setText(""); setStatus("idle");
    if (areaRef.current) areaRef.current.style.height = "auto";
  }

  return (
    <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
      <textarea
        ref={areaRef}
        value={text}
        onChange={(e) => { setText(e.target.value); setStatus("idle"); autoResize(); }}
        placeholder="Start typing your notes…"
        rows={4}
        style={{
          width: "100%", resize: "none", border: "1px solid #e0e0e0", borderRadius: 3,
          padding: "8px 10px", fontSize: 13, color: "#111111", lineHeight: 1.6,
          background: "#ffffff", outline: "none", boxSizing: "border-box",
          fontFamily: "inherit", overflow: "hidden", minHeight: 80,
        }}
      />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 10, color: "#cccccc" }}>{text.length} chars</span>
        <div style={{ display: "flex", gap: 6 }}>
          {text.length > 0 && (
            <button onClick={clear} style={{
              height: 28, paddingInline: 10, border: "1px solid #e0e0e0",
              borderRadius: 3, background: "#ffffff", color: "#888888",
              fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
            }}>
              <RotateCcw size={10} /> Clear
            </button>
          )}
          <button onClick={save} disabled={!text.trim()} style={{
            height: 28, paddingInline: 12, border: "1px solid #111111",
            borderRadius: 3, background: text.trim() ? "#111111" : "#e0e0e0",
            color: "#ffffff", fontSize: 11, fontWeight: 600, cursor: text.trim() ? "pointer" : "default",
            display: "flex", alignItems: "center", gap: 5,
          }}>
            {status === "saving"
              ? <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />
              : <Save size={11} />}
            {status === "saved" ? "Saved!" : "Save Note"}
          </button>
        </div>
      </div>
      {status === "error" && <p style={{ margin: 0, fontSize: 11, color: "#e53935" }}>Failed to save — try again.</p>}
    </div>
  );
}
