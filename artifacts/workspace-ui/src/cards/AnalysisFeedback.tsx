import { CheckCircle2, TrendingUp, AlertCircle, Tag } from "lucide-react";

interface Score {
  dimension: string;
  level: string;
  normalizedScore: number;
}

interface AnalysisResult {
  scores?: Score[];
  gaps?: string[];
  strengths?: string[];
  summary?: string;
  insights?: {
    confidenceLabel?: string;
    coherenceLabel?: string;
    allTags?: { tag: string; count: number }[];
  };
  analyzedAt?: string;
}

const LEVEL_COLOR: Record<string, string> = {
  strong: "#4caf50",
  moderate: "#ff9800",
  weak: "#f44336",
  absent: "#cccccc",
  emerging: "#2196f3",
};

const CONF_COLOR: Record<string, string> = {
  high: "#4caf50",
  medium: "#ff9800",
  low: "#f44336",
};

export function AnalysisFeedback({ analysis }: { analysis: AnalysisResult }) {
  const confidence = analysis.insights?.confidenceLabel ?? "low";
  const topTags = (analysis.insights?.allTags ?? []).slice(0, 6).map((t) => t.tag);
  const strengths = analysis.strengths ?? [];
  const gaps = analysis.gaps ?? [];

  return (
    <div style={{
      marginTop: 10, padding: "10px 12px",
      border: "1px solid #e8f5e9", borderRadius: 4,
      background: "#f9fdf9",
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <CheckCircle2 size={13} strokeWidth={2} style={{ color: "#4caf50", flexShrink: 0 }} />
        <span style={{ fontSize: 11, fontWeight: 700, color: "#2e7d32", letterSpacing: "0.04em", textTransform: "uppercase" }}>
          Analysis Updated
        </span>
        <span style={{
          marginLeft: "auto", fontSize: 9, fontWeight: 700,
          padding: "2px 6px", borderRadius: 10,
          background: CONF_COLOR[confidence] ?? "#ccc",
          color: "#ffffff", textTransform: "uppercase", letterSpacing: "0.06em",
        }}>
          {confidence} confidence
        </span>
      </div>

      {/* Summary */}
      {analysis.summary && (
        <p style={{ margin: "0 0 8px", fontSize: 11, color: "#444444", lineHeight: 1.5 }}>
          {analysis.summary.length > 160 ? analysis.summary.slice(0, 160) + "…" : analysis.summary}
        </p>
      )}

      {/* Scores bar */}
      {analysis.scores && analysis.scores.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 8 }}>
          {analysis.scores.map((s) => (
            <div key={s.dimension} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 9, width: 90, color: "#888888", textTransform: "capitalize", flexShrink: 0 }}>
                {s.dimension}
              </span>
              <div style={{ flex: 1, height: 4, background: "#eeeeee", borderRadius: 2, overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 2,
                  width: `${Math.max(4, s.normalizedScore)}%`,
                  background: LEVEL_COLOR[s.level] ?? "#cccccc",
                  transition: "width 0.4s ease",
                }} />
              </div>
              <span style={{ fontSize: 9, color: LEVEL_COLOR[s.level] ?? "#aaa", width: 55, textAlign: "right", textTransform: "capitalize", flexShrink: 0 }}>
                {s.level}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Strengths + Gaps */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: topTags.length > 0 ? 8 : 0 }}>
        {strengths.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
            <TrendingUp size={11} style={{ color: "#4caf50", flexShrink: 0 }} />
            {strengths.map((s) => (
              <span key={s} style={{ fontSize: 10, padding: "2px 7px", borderRadius: 10, background: "#e8f5e9", color: "#2e7d32", fontWeight: 500 }}>{s}</span>
            ))}
          </div>
        )}
        {gaps.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
            <AlertCircle size={11} style={{ color: "#ff9800", flexShrink: 0 }} />
            {gaps.slice(0, 3).map((g) => (
              <span key={g} style={{ fontSize: 10, padding: "2px 7px", borderRadius: 10, background: "#fff3e0", color: "#e65100", fontWeight: 500 }}>{g}</span>
            ))}
          </div>
        )}
      </div>

      {/* Top tags */}
      {topTags.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
          <Tag size={10} style={{ color: "#aaaaaa", flexShrink: 0 }} />
          {topTags.map((t) => (
            <span key={t} style={{ fontSize: 10, padding: "2px 6px", borderRadius: 10, background: "#f0f0f0", color: "#555555" }}>{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}
