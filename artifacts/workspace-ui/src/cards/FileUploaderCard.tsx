import { useRef, useState } from "react";
import { Upload, FileText, FileImage, FileCode, File, X, Loader2, FlaskConical } from "lucide-react";
import { AnalysisFeedback } from "./AnalysisFeedback";

interface UploadEntry {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  status: "pending" | "reading" | "uploading" | "analysing" | "done" | "error";
  errorMsg?: string;
  analysis?: Record<string, unknown>;
  fileId?: string;
  previewUrl?: string;
}

function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function guessType(mimeType: string, name: string): string {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.includes("pdf") || name.toLowerCase().endsWith(".pdf")) return "pdf";
  if (mimeType.includes("audio") || /\.(mp3|wav|ogg|flac|m4a)$/i.test(name)) return "audio";
  if (mimeType.includes("video") || /\.(mp4|mov|avi|webm|mkv)$/i.test(name)) return "video";
  if (mimeType.includes("json") || mimeType.includes("csv") || mimeType.includes("text") || /\.(txt|md|csv|json|xml|yaml|yml|ts|tsx|js|jsx|py|sql|sh)$/i.test(name)) return "text";
  if (/\.(doc|docx|rtf)$/i.test(name)) return "doc";
  return "doc";
}

function FileIcon({ mimeType }: { mimeType: string }) {
  const s = { size: 13, strokeWidth: 1.8 };
  if (mimeType.startsWith("image/")) return <FileImage {...s} style={{ color: "#7c3aed" }} />;
  if (mimeType.includes("text") || mimeType.includes("json") || mimeType.includes("csv"))
    return <FileCode {...s} style={{ color: "#0284c7" }} />;
  if (mimeType.includes("pdf") || mimeType.includes("word"))
    return <FileText {...s} style={{ color: "#dc2626" }} />;
  return <File {...s} style={{ color: "#888888" }} />;
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Queued",
  reading: "Reading…",
  uploading: "Uploading…",
  analysing: "Analysing…",
  done: "Saved",
  error: "Error",
};

const STATUS_COLOR: Record<string, string> = {
  pending: "#aaaaaa",
  reading: "#2196f3",
  uploading: "#9c27b0",
  analysing: "#ff9800",
  done: "#4caf50",
  error: "#f44336",
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export function FileUploaderCard() {
  const [entries, setEntries] = useState<UploadEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function patch(id: string, update: Partial<UploadEntry>) {
    setEntries((p) => p.map((e) => (e.id === id ? { ...e, ...update } : e)));
  }

  async function processFile(file: File) {
    const id = `${Date.now()}-${file.name}`;
    const entry: UploadEntry = {
      id,
      name: file.name,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
      status: "reading",
    };
    setEntries((p) => [...p, entry]);

    try {
      const dataUrl = await readFileAsDataUrl(file);
      patch(id, { status: "uploading" });

      const response = await fetch("/api/files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          contentBase64: dataUrl,
          type: guessType(file.type, file.name),
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(err.error ?? response.statusText);
      }

      const data = await response.json();
      const fileId = data.file?.id ?? data.item?.id;
      const previewUrl = fileId ? `/api/files/${fileId}` : undefined;

      patch(id, {
        status: "done",
        fileId,
        previewUrl,
        analysis: data.analysis ?? null,
      });
      setExpanded(id);
    } catch (e) {
      patch(id, { status: "error", errorMsg: String(e) });
    }
  }

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    Array.from(incoming).forEach(processFile);
  }

  function remove(id: string) {
    setEntries((p) => p.filter((e) => e.id !== id));
    if (expanded === id) setExpanded(null);
  }

  return (
    <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
        style={{
          border: `2px dashed ${dragging ? "#111111" : "#dddddd"}`,
          borderRadius: 4, padding: "16px 12px",
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", gap: 6,
          background: dragging ? "#f5f5f5" : "#fafafa",
          cursor: "pointer", transition: "border-color 0.15s, background 0.15s",
        }}
      >
        <Upload size={18} strokeWidth={1.5} style={{ color: dragging ? "#111111" : "#bbbbbb" }} />
        <span style={{ fontSize: 12, color: "#888888" }}>
          {dragging ? "Drop to upload into inventory" : "Click or drag files to upload"}
        </span>
        <span style={{ fontSize: 10, color: "#cccccc" }}>
          PDFs, images, text files and CSVs stay in the inventory and remain viewable
        </span>
      </div>

      <input ref={inputRef} type="file" multiple style={{ display: "none" }} onChange={(e) => addFiles(e.target.files)} />

      {entries.map((f) => {
        const isImage = f.mimeType.startsWith("image/") || /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(f.name);
        const isPdf = f.mimeType.includes("pdf") || /\.pdf$/i.test(f.name);

        return (
          <div key={f.id} style={{ border: "1px solid #eeeeee", borderRadius: 3, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", background: "#fafafa", cursor: "default" }}>
              <FileIcon mimeType={f.mimeType} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#111111", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {f.name}
                </div>
                <div style={{ fontSize: 10, color: "#aaaaaa" }}>{fmtSize(f.size)}</div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                {(f.status === "reading" || f.status === "uploading" || f.status === "analysing") && (
                  <Loader2 size={11} style={{ color: STATUS_COLOR[f.status], animation: "spin 1s linear infinite" }} />
                )}
                {f.status === "analysing" && (
                  <FlaskConical size={11} style={{ color: "#ff9800" }} />
                )}
                <span style={{ fontSize: 9, fontWeight: 700, color: STATUS_COLOR[f.status], textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {STATUS_LABELS[f.status]}
                </span>
              </div>

              <button onClick={(e) => { e.stopPropagation(); remove(f.id); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#cccccc", padding: 0, display: "flex", flexShrink: 0 }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#cc3333")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#cccccc")}>
                <X size={11} strokeWidth={2.5} />
              </button>
            </div>

            {f.status === "error" && f.errorMsg && (
              <div style={{ padding: "6px 10px", fontSize: 11, color: "#e53935", background: "#fff0f0" }}>
                {f.errorMsg}
              </div>
            )}

            {f.status === "done" && f.previewUrl && expanded === f.id && (
              <div style={{ padding: "0 10px 10px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <a href={f.previewUrl} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#111111", fontWeight: 600 }}>
                    Open file
                  </a>
                </div>

                {isImage ? (
                  <img src={f.previewUrl} alt={f.name} style={{ maxWidth: "100%", maxHeight: 220, border: "1px solid #eeeeee", background: "#fafafa", objectFit: "contain" }} />
                ) : isPdf ? (
                  <iframe src={f.previewUrl} title={f.name} style={{ width: "100%", minHeight: 220, border: "1px solid #eeeeee", background: "#fafafa" }} />
                ) : (
                  <div style={{ padding: "8px 10px", border: "1px solid #eeeeee", background: "#fafafa", fontSize: 11, color: "#666666" }}>
                    File saved in inventory — open it in a new tab to view the original content.
                  </div>
                )}
              </div>
            )}

            {f.status === "done" && f.analysis && expanded === f.id && (
              <div style={{ padding: "0 10px 10px" }}>
                <AnalysisFeedback analysis={f.analysis as any} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
