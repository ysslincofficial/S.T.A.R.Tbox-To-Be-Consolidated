import { useFetch } from "@/lib/useFetch";
import { Loading, Empty, Err, panelStyles, TypeBadge } from "./shared";

interface Score { dimension: string; level: string; normalizedScore: number; }
interface AnalysisResult {
  summary?: string;
  scores?: Score[];
  strengths?: string[];
  gaps?: string[];
  recommendations?: { title?: string; description?: string; priority?: string }[];
  insights?: { confidenceLabel?: string; coherenceLabel?: string; sourceDiversity?: number };
  analyzedAt?: string;
}

export function AnalysisPanel() {
  const { data, loading, error } = useFetch<AnalysisResult>("/api/analyze/latest");
  if (loading) return <Loading />;
  if (error) return <Err message={error} />;
  if (!data) return <Empty message="No analysis has been run yet" />;

  return (
    <div style={panelStyles.container}>
      {data.summary && <div style={{ ...panelStyles.card, fontSize: 12, color: "#444444", lineHeight: 1.5 }}>{data.summary}</div>}
      {data.insights && (
        <div style={panelStyles.card}>
          <div style={panelStyles.label}>Confidence</div>
          <div style={panelStyles.value}>{data.insights.confidenceLabel ?? "Unknown"}</div>
          {data.insights.coherenceLabel && <div style={{ fontSize: 11, color: "#777777", marginTop: 4 }}>Coherence: {data.insights.coherenceLabel}</div>}
        </div>
      )}
      {data.scores && data.scores.length > 0 && (
        <div style={panelStyles.card}>
          <div style={panelStyles.label}>Dimension scores</div>
          {data.scores.map((score) => (
            <div key={score.dimension} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 7 }}>
              <span style={{ width: 90, fontSize: 11, color: "#666666", textTransform: "capitalize" }}>{score.dimension}</span>
              <div style={{ flex: 1, height: 5, background: "#eeeeee", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ width: `${Math.max(0, Math.min(100, score.normalizedScore * 100))}%`, height: "100%", background: score.level === "strong" ? "#4caf50" : score.level === "weak" ? "#f44336" : "#ff9800" }} />
              </div>
              <TypeBadge type={score.level} />
            </div>
          ))}
        </div>
      )}
      {data.strengths && data.strengths.length > 0 && <div style={panelStyles.card}><div style={panelStyles.label}>Strengths</div>{data.strengths.map((item) => <span key={item} style={panelStyles.tag}>{item}</span>)}</div>}
      {data.gaps && data.gaps.length > 0 && <div style={panelStyles.card}><div style={panelStyles.label}>Gaps</div>{data.gaps.map((item) => <span key={item} style={panelStyles.tag}>{item}</span>)}</div>}
      {data.analyzedAt && <div style={{ fontSize: 10, color: "#cccccc", marginTop: 8 }}>Updated {new Date(data.analyzedAt).toLocaleString()}</div>}
    </div>
  );
}
