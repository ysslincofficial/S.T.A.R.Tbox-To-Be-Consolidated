import { useFetch } from "@/lib/useFetch";
import { Loading, Err, panelStyles } from "./shared";

interface InventorySummary {
  hasIdentity: boolean; culturalFrameworkCount: number; integrationCount: number;
  brainstormCount: number; ecosystemCount: number; recommendationCount: number;
  lastAnalyzed: string | null; totalItems: number;
  designProfileExists: boolean; storageFiles: string[]; storageSizeBytes: number;
}

export function InventoryPanel() {
  const { data, loading, error } = useFetch<InventorySummary>("/api/inventory");

  if (loading) return <Loading />;
  if (error) return <Err message={error} />;
  if (!data) return null;

  const counts = [
    { label: "Brainstorm", value: data.brainstormCount },
    { label: "Integrations", value: data.integrationCount },
    { label: "Frameworks", value: data.culturalFrameworkCount },
    { label: "Ecosystem", value: data.ecosystemCount },
    { label: "Recommendations", value: data.recommendationCount },
  ];

  const flags = [
    { label: "Identity", value: data.hasIdentity },
    { label: "Design Profile", value: data.designProfileExists },
  ];

  const kb = (data.storageSizeBytes / 1024).toFixed(1);

  return (
    <div style={panelStyles.container}>
      {/* Count grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
        {counts.map(({ label, value }) => (
          <div key={label} style={{ padding: "10px 12px", border: "1px solid #eeeeee", borderRadius: 4 }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#111111", lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: 10, color: "#aaaaaa", marginTop: 3, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
          </div>
        ))}
        <div style={{ padding: "10px 12px", border: "1px solid #eeeeee", borderRadius: 4 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#111111", lineHeight: 1 }}>{data.totalItems}</div>
          <div style={{ fontSize: 10, color: "#aaaaaa", marginTop: 3, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>Total Items</div>
        </div>
      </div>

      {/* Status flags */}
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {flags.map(({ label, value }) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: value ? "#4caf50" : "#cccccc" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: value ? "#4caf50" : "#dddddd", display: "inline-block" }} />
            {label}
          </div>
        ))}
      </div>

      {/* Meta */}
      <div style={{ fontSize: 11, color: "#bbbbbb", display: "flex", flexDirection: "column", gap: 3 }}>
        {data.lastAnalyzed && (
          <div>Last analyzed: {new Date(data.lastAnalyzed).toLocaleString()}</div>
        )}
        <div>Storage: {kb} KB · {data.storageFiles.length} files</div>
      </div>
    </div>
  );
}
