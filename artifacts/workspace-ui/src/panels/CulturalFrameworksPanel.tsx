import { useFetch } from "@/lib/useFetch";
import { Loading, Empty, Err, panelStyles, TypeBadge } from "./shared";

interface CulturalFramework {
  id: string; name: string; type: string; description?: string;
  tags: string[]; weight: number; createdAt: string;
}

export function CulturalFrameworksPanel() {
  const { data, loading, error } = useFetch<CulturalFramework[]>("/api/cultural-frameworks");

  if (loading) return <Loading />;
  if (error) return <Err message={error} />;
  if (!data?.length) return <Empty message="No cultural frameworks yet" />;

  return (
    <div style={panelStyles.container}>
      {data.map((f) => (
        <div key={f.id} style={panelStyles.card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 5 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#111111" }}>{f.name}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <TypeBadge type={f.type} />
              <span style={{ fontSize: 10, color: "#aaaaaa" }}>×{f.weight.toFixed(1)}</span>
            </div>
          </div>
          {f.description && <div style={{ fontSize: 12, color: "#555555", marginBottom: 6 }}>{f.description}</div>}
          <div>{f.tags.map((t) => <span key={t} style={panelStyles.tag}>{t}</span>)}</div>
        </div>
      ))}
    </div>
  );
}
