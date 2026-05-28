import { useFetch } from "@/lib/useFetch";
import { Loading, Empty, Err, panelStyles, TypeBadge } from "./shared";

interface EcosystemResource {
  id: string; name: string; type: string; url?: string;
  description?: string; tags: string[]; createdAt: string;
}

export function EcosystemPanel() {
  const { data, loading, error } = useFetch<EcosystemResource[]>("/api/ecosystem");

  if (loading) return <Loading />;
  if (error) return <Err message={error} />;
  if (!data?.length) return <Empty message="No ecosystem resources yet" />;

  return (
    <div style={panelStyles.container}>
      {data.map((r) => (
        <div key={r.id} style={panelStyles.card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#111111" }}>{r.name}</span>
            <TypeBadge type={r.type} />
          </div>
          {r.description && (
            <div style={{ fontSize: 12, color: "#555555", marginBottom: 6, lineHeight: 1.5 }}>
              {r.description.length > 120 ? r.description.slice(0, 120) + "…" : r.description}
            </div>
          )}
          {r.url && (
            <div style={{ fontSize: 11, color: "#aaaaaa", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 4 }}>
              {r.url}
            </div>
          )}
          <div>{r.tags.map((t) => <span key={t} style={panelStyles.tag}>{t}</span>)}</div>
        </div>
      ))}
    </div>
  );
}
