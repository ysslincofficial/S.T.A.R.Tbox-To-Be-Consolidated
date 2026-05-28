import { useFetch } from "@/lib/useFetch";
import { Loading, Empty, Err, panelStyles, TypeBadge } from "./shared";

interface BrainstormItem {
  id: string; title: string; content?: string; type: string;
  tags: string[]; createdAt: string;
}

export function BrainstormPanel() {
  const { data, loading, error } = useFetch<BrainstormItem[]>("/api/brainstorm");

  if (loading) return <Loading />;
  if (error) return <Err message={error} />;
  if (!data?.length) return <Empty message="No brainstorm items yet" />;

  return (
    <div style={panelStyles.container}>
      {data.map((item) => (
        <div key={item.id} style={panelStyles.card}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#111111", flex: 1 }}>{item.title}</span>
            <TypeBadge type={item.type} />
          </div>
          {item.content && (
            <div style={{ fontSize: 12, color: "#555555", marginBottom: 6, lineHeight: 1.5 }}>
              {item.content.length > 120 ? item.content.slice(0, 120) + "…" : item.content}
            </div>
          )}
          <div>{item.tags.map((t) => <span key={t} style={panelStyles.tag}>{t}</span>)}</div>
          <div style={{ fontSize: 10, color: "#cccccc", marginTop: 4 }}>
            {new Date(item.createdAt).toLocaleDateString()}
          </div>
        </div>
      ))}
    </div>
  );
}
