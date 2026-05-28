import { useRef, useState } from "react";
import { Upload, FileText, FileImage, FileCode, File, X } from "lucide-react";

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  addedAt: Date;
}

function fileIcon(type: string) {
  if (type.startsWith("image/")) return <FileImage size={13} strokeWidth={1.8} style={{ color: "#7c3aed" }} />;
  if (type.includes("text") || type.includes("json") || type.includes("csv")) return <FileCode size={13} strokeWidth={1.8} style={{ color: "#0284c7" }} />;
  if (type.includes("pdf") || type.includes("word") || type.includes("document")) return <FileText size={13} strokeWidth={1.8} style={{ color: "#dc2626" }} />;
  return <File size={13} strokeWidth={1.8} style={{ color: "#888888" }} />;
}

function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function FileUploaderCard() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    const newEntries: UploadedFile[] = Array.from(incoming).map((f) => ({
      id: `${Date.now()}-${f.name}`,
      name: f.name,
      size: f.size,
      type: f.type,
      addedAt: new Date(),
    }));
    setFiles((p) => [...p, ...newEntries]);
  }

  function remove(id: string) {
    setFiles((p) => p.filter((f) => f.id !== id));
  }

  return (
    <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      {/* Drop zone */}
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
          {dragging ? "Drop files here" : "Click or drag files to upload"}
        </span>
        <span style={{ fontSize: 10, color: "#cccccc" }}>Any file type accepted</span>
      </div>

      <input
        ref={inputRef} type="file" multiple
        style={{ display: "none" }}
        onChange={(e) => addFiles(e.target.files)}
      />

      {/* File list */}
      {files.map((f) => (
        <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", border: "1px solid #eeeeee", borderRadius: 3, background: "#fafafa" }}>
          <span style={{ flexShrink: 0 }}>{fileIcon(f.type)}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#111111", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
            <div style={{ fontSize: 10, color: "#aaaaaa" }}>{fmtSize(f.size)}</div>
          </div>
          <button onClick={() => remove(f.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#cccccc", padding: 0, display: "flex" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#cc3333")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#cccccc")}>
            <X size={11} strokeWidth={2.5} />
          </button>
        </div>
      ))}
    </div>
  );
}
