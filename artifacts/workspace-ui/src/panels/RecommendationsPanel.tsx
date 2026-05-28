import { useFetch } from "@/lib/useFetch";
import { Loading, Empty, Err, panelStyles, TypeBadge, StatusDot } from "./shared";

interface Recommendation {
  id: string; title: string; description?: string; source: string;
  priority: string; status: string; tags: string[]; createdAt: string;
}

export function RecommendationsPanel() {
  const { data, loading, error } = useFetch<Recommendation[]>("/api/recommendations");

  if (loading) return <Loading />;
  if (error) return <Err message={error} />;
  if (!data?.length) return <Empty message="No recommendations yet — run an analysis to generate some" />;

  const PRIORITY_COLOR: Record<string, string> = {
    high: "#ffebee", medium: "#fff8e1", low: "#e8f5e9",
  };

  return (
    <div style={panelStyles.container}>
      {data.map((r) => (
        <div key={r.id} style={{ ...panelStyles.card, borderLeft: `3px solid ${r.priority === "high" ? "#ef5350" : r.priority === "medium" ? "#ffa726" : "#66bb6a"}` }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#111111", flex: 1 }}>{r.title}</span>
            <TypeBadge type={r.source} />
          </div>
          {r.description && (
            <div style={{ fontSize: 12, color: "#555555", marginBottom: 6, lineHeight: 1.5 }}>
              {r.description.length > 120 ? r.description.slice(0, 120) + "…" : r.description}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <StatusDot status={r.status} />
            <span style={{ fontSize: 11, color: "#777777", textTransform: "capitalize" }}>{r.status}</span>
            <span style={{ fontSize: 10, color: "#bbbbbb" }}>·</span>
            <span style={{ fontSize: 10, color: "#aaaaaa", textTransform: "capitalize" }}>{r.priority} priority</span>
          </div>
          {r.tags.length > 0 && (
            <div style={{ marginTop: 5 }}>{r.tags.map((t) => <span key={t} style={panelStyles.tag}>{t}</span>)}</div>
          )}
        </div>
      ))}
    </div>
  );
}
