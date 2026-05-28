import { useFetch } from "@/lib/useFetch";
import { Loading, Empty, Err, panelStyles, TypeBadge, StatusDot } from "./shared";

interface Integration {
  id: string; name: string; type: string; url: string;
  status: string; lastSynced?: string; tags: string[]; notes?: string; createdAt: string;
}

export function IntegrationsPanel() {
  const { data, loading, error } = useFetch<Integration[]>("/api/integrations");

  if (loading) return <Loading />;
  if (error) return <Err message={error} />;
  if (!data?.length) return <Empty message="No integrations yet" />;

  return (
    <div style={panelStyles.container}>
      {data.map((i) => (
        <div key={i.id} style={panelStyles.card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#111111" }}>{i.name}</span>
            <TypeBadge type={i.type} />
          </div>
          <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
            <StatusDot status={i.status} />
            <span style={{ fontSize: 11, color: "#777777", textTransform: "capitalize" }}>{i.status}</span>
            {i.lastSynced && (
              <span style={{ fontSize: 10, color: "#bbbbbb", marginLeft: 8 }}>
                synced {new Date(i.lastSynced).toLocaleDateString()}
              </span>
            )}
          </div>
          <div style={{ fontSize: 11, color: "#aaaaaa", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {i.url}
          </div>
          {i.tags.length > 0 && (
            <div style={{ marginTop: 5 }}>{i.tags.map((t) => <span key={t} style={panelStyles.tag}>{t}</span>)}</div>
          )}
        </div>
      ))}
    </div>
  );
}
