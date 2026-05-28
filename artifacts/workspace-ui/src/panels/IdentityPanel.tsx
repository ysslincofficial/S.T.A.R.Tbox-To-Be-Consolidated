import { useFetch } from "@/lib/useFetch";
import { Loading, Empty, Err, panelStyles } from "./shared";

interface Identity {
  id: string; name: string; role?: string; sector?: string; region?: string;
  goals: string[]; strengths: string[]; interests: string[];
  createdAt: string; updatedAt: string;
}

export function IdentityPanel() {
  const { data, loading, error } = useFetch<Identity>("/api/identity");

  if (loading) return <Loading />;
  if (error) return <Empty message="No identity set yet" />;
  if (!data) return <Empty message="No identity set yet" />;

  const Row = ({ label, value }: { label: string; value?: string }) =>
    value ? (
      <div style={{ marginBottom: 10 }}>
        <div style={panelStyles.label}>{label}</div>
        <div style={panelStyles.value}>{value}</div>
      </div>
    ) : null;

  const Tags = ({ label, items }: { label: string; items: string[] }) =>
    items.length > 0 ? (
      <div style={{ marginBottom: 10 }}>
        <div style={panelStyles.label}>{label}</div>
        <div>{items.map((t) => <span key={t} style={panelStyles.tag}>{t}</span>)}</div>
      </div>
    ) : null;

  return (
    <div style={panelStyles.container}>
      <div style={{ fontSize: 20, fontWeight: 700, color: "#111111", marginBottom: 14 }}>{data.name}</div>
      <Row label="Role" value={data.role ?? undefined} />
      <Row label="Sector" value={data.sector ?? undefined} />
      <Row label="Region" value={data.region ?? undefined} />
      <Tags label="Goals" items={data.goals} />
      <Tags label="Strengths" items={data.strengths} />
      <Tags label="Interests" items={data.interests} />
      <div style={{ fontSize: 10, color: "#cccccc", marginTop: 12 }}>
        Updated {new Date(data.updatedAt).toLocaleDateString()}
      </div>
    </div>
  );
}
