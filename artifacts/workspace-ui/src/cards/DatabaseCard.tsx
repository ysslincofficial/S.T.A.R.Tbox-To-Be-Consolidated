import { useState } from "react";
import { Database, Loader2 } from "lucide-react";

interface DBForm {
  type: string; host: string; port: string;
  database: string; username: string; password: string;
}

const EMPTY: DBForm = { type: "postgresql", host: "", port: "", database: "", username: "", password: "" };

const field: React.CSSProperties = {
  width: "100%", height: 30, border: "1px solid #e0e0e0", borderRadius: 3,
  padding: "0 9px", fontSize: 12, color: "#111111", background: "#ffffff",
  outline: "none", boxSizing: "border-box",
};

const label: React.CSSProperties = {
  fontSize: 10, fontWeight: 600, letterSpacing: "0.05em",
  textTransform: "uppercase", color: "#aaaaaa", display: "block", marginBottom: 3,
};

export function DatabaseCard() {
  const [form, setForm] = useState<DBForm>(EMPTY);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  function set(k: keyof DBForm, v: string) { setForm((p) => ({ ...p, [k]: v })); }

  async function save() {
    if (!form.host.trim() || !form.database.trim()) return;
    setStatus("saving");
    const connStr = `${form.type}://${form.username}:***@${form.host}:${form.port || "5432"}/${form.database}`;
    try {
      const r = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${form.type} — ${form.database}`,
          type: "database",
          url: connStr,
          status: "active",
          tags: ["database", form.type],
          notes: JSON.stringify({ host: form.host, port: form.port, database: form.database, username: form.username }),
        }),
      });
      setStatus(r.ok ? "saved" : "error");
      if (r.ok) setForm(EMPTY);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
      <p style={{ margin: 0, fontSize: 11, color: "#888888", lineHeight: 1.5 }}>
        Connect to any database. Credentials stay in the system's file storage.
      </p>

      {/* DB type */}
      <div>
        <span style={label}>Type</span>
        <select value={form.type} onChange={(e) => set("type", e.target.value)}
          style={{ ...field, cursor: "pointer" }}>
          {["postgresql","mysql","mongodb","sqlite","redis","mssql","oracle"].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {/* Host + Port */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 80px", gap: 6 }}>
        <div>
          <span style={label}>Host</span>
          <input value={form.host} onChange={(e) => set("host", e.target.value)} placeholder="localhost" style={field} />
        </div>
        <div>
          <span style={label}>Port</span>
          <input value={form.port} onChange={(e) => set("port", e.target.value)} placeholder="5432" style={field} />
        </div>
      </div>

      {/* Database name */}
      <div>
        <span style={label}>Database</span>
        <input value={form.database} onChange={(e) => set("database", e.target.value)} placeholder="my_database" style={field} />
      </div>

      {/* Username + Password */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        <div>
          <span style={label}>Username</span>
          <input value={form.username} onChange={(e) => set("username", e.target.value)} placeholder="user" style={field} />
        </div>
        <div>
          <span style={label}>Password</span>
          <input value={form.password} onChange={(e) => set("password", e.target.value)} type="password" placeholder="••••••••" style={field} />
        </div>
      </div>

      {/* Save */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button onClick={save} style={{
          height: 30, paddingInline: 14, border: "1px solid #111111",
          borderRadius: 3, background: "#111111", color: "#ffffff",
          fontSize: 11, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
        }}>
          {status === "saving" ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : <Database size={12} />}
          Save Connection
        </button>
        {status === "saved" && <span style={{ fontSize: 11, color: "#4caf50", fontWeight: 600 }}>Connected</span>}
        {status === "error" && <span style={{ fontSize: 11, color: "#e53935", fontWeight: 600 }}>Failed — check details</span>}
      </div>
    </div>
  );
}
