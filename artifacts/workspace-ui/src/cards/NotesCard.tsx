import { useRef, useState } from "react";
import { Save, Loader2, RotateCcw, FlaskConical } from "lucide-react";
import { AnalysisFeedback } from "./AnalysisFeedback";

interface SavedResult {
  item: { id: string; title: string; tags: string[] };
  analysis: Record<string, unknown>;
}

export function NotesCard() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "analyzing" | "done" | "error">("idle");
  const [result, setResult] = useState<SavedResult | null>(null);
  const [error, setError] = useState("");
  const areaRef = useRef<HTMLTextAreaElement>(null);

  function autoResize() {
    const el = areaRef.current;
    if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; }
  }

  async function save() {
    if (!text.trim()) return;
    setStatus("saving");
    setResult(null);
    setError("");

    try {
      setStatus("analyzing");
      const r = await fetch("/api/brainstorm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: text.trim().split("\n")[0].slice(0, 80) || "Note",
          content: text.trim(),
          type: "doc",
          tags: ["notes"],
        }),
      });

      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: r.statusText }));
        throw new Error(err.error ?? r.statusText);
      }

      const data: SavedResult = await r.json();
      setResult(data);
      setStatus("done");
      setText("");
      if (areaRef.current) areaRef.current.style.height = "auto";
    } catch (e) {
      setError(String(e));
      setStatus("error");
    }
  }

  function reset() {
    setText(""); setStatus("idle"); setResult(null); setError("");
    if (areaRef.current) areaRef.current.style.height = "auto";
  }

  const busy = status === "saving" || status === "analyzing";

  return (
    <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>

      {/* Status banner while analyzing */}
      {status === "analyzing" && (
        <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 10px", background: "#f5f0ff", border: "1px solid #ede0ff", borderRadius: 4 }}>
          <FlaskConical size={12} style={{ color: "#7c3aed", flexShrink: 0, animation: "spin 2s linear infinite" }} />
          <span style={{ fontSize: 11, color: "#5b21b6" }}>Saving and running algorithmic analysis…</span>
        </div>
      )}

      {/* Text area */}
      <textarea
        ref={areaRef}
        value={text}
        onChange={(e) => { setText(e.target.value); if (status !== "idle") setStatus("idle"); autoResize(); }}
        placeholder="Start typing your notes… the system will analyse them automatically when you save."
        rows={4}
        disabled={busy}
        style={{
          width: "100%", resize: "none",
          border: "1px solid #e0e0e0", borderRadius: 3,
          padding: "8px 10px", fontSize: 13, color: "#111111", lineHeight: 1.6,
          background: busy ? "#fafafa" : "#ffffff", outline: "none",
          boxSizing: "border-box", fontFamily: "inherit",
          overflow: "hidden", minHeight: 80,
        }}
      />

      {/* Actions row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 10, color: "#cccccc" }}>{text.length} chars</span>
        <div style={{ display: "flex", gap: 6 }}>
          {(text.length > 0 || status === "done") && (
            <button onClick={reset} style={{
              height: 28, paddingInline: 10, border: "1px solid #e0e0e0",
              borderRadius: 3, background: "#ffffff", color: "#888888",
              fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
            }}>
              <RotateCcw size={10} /> Clear
            </button>
          )}
          <button
            onClick={save}
            disabled={!text.trim() || busy}
            style={{
              height: 28, paddingInline: 12, borderRadius: 3,
              border: "1px solid #111111",
              background: (!text.trim() || busy) ? "#e0e0e0" : "#111111",
              color: "#ffffff", fontSize: 11, fontWeight: 600,
              cursor: (!text.trim() || busy) ? "default" : "pointer",
              display: "flex", alignItems: "center", gap: 5,
            }}
          >
            {busy
              ? <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />
              : <Save size={11} />}
            {status === "analyzing" ? "Analysing…" : "Save & Analyse"}
          </button>
        </div>
      </div>

      {/* Error */}
      {status === "error" && (
        <p style={{ margin: 0, fontSize: 11, color: "#e53935", background: "#fff0f0", padding: "6px 8px", borderRadius: 3 }}>
          {error || "Failed to save — check the connection."}
        </p>
      )}

      {/* Analysis feedback */}
      {status === "done" && result?.analysis && (
        <AnalysisFeedback analysis={result.analysis as any} />
      )}
    </div>
  );
}
