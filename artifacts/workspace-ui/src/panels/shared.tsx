import { Loader2 } from "lucide-react";

export const panelStyles = {
  container: {
    padding: 14,
    height: "100%",
    overflowY: "auto" as const,
    boxSizing: "border-box" as const,
  },
  card: {
    padding: "10px 12px",
    borderRadius: 4,
    border: "1px solid #eeeeee",
    marginBottom: 6,
    background: "#ffffff",
  },
  label: {
    fontSize: 10,
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase" as const,
    color: "#aaaaaa",
    marginBottom: 2,
  },
  value: {
    fontSize: 13,
    color: "#111111",
  },
  tag: {
    display: "inline-block",
    fontSize: 10,
    fontWeight: 500,
    padding: "2px 7px",
    borderRadius: 10,
    background: "#f0f0f0",
    color: "#555555",
    marginRight: 4,
    marginBottom: 4,
  },
};

export function Loading() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", gap: 8, color: "#bbbbbb" }}>
      <Loader2 size={16} strokeWidth={2} style={{ animation: "spin 1s linear infinite" }} />
      <span style={{ fontSize: 12 }}>Loading…</span>
    </div>
  );
}

export function Empty({ message }: { message: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#cccccc", fontSize: 12 }}>
      {message}
    </div>
  );
}

export function Err({ message }: { message: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#e57373", fontSize: 12 }}>
      Error: {message}
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  active: "#4caf50", inactive: "#9e9e9e", error: "#f44336",
  pending: "#ff9800", completed: "#4caf50", dismissed: "#9e9e9e",
};

export function StatusDot({ status }: { status: string }) {
  return (
    <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: STATUS_COLORS[status] ?? "#cccccc", marginRight: 5 }} />
  );
}

const TYPE_COLORS: Record<string, string> = {
  url: "#e3f2fd", rss: "#fce4ec", api: "#f3e5f5", database: "#e8f5e9",
  regional: "#fff3e0", industry: "#e8eaf6", community: "#fce4ec",
  creative: "#f3e5f5", mindset: "#e0f7fa", global: "#f1f8e9",
  funding: "#fff8e1", partner: "#e8f5e9", tool: "#e3f2fd", resource: "#fce4ec",
  algorithmic: "#e8f5e9", manual: "#fff3e0", ai: "#f3e5f5",
};

export function TypeBadge({ type }: { type: string }) {
  return (
    <span style={{
      fontSize: 9, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase",
      padding: "2px 6px", borderRadius: 3,
      background: TYPE_COLORS[type] ?? "#f5f5f5", color: "#444444",
    }}>
      {type}
    </span>
  );
}
