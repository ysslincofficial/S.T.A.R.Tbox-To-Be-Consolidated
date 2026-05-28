import { useFetch } from "@/lib/useFetch";
import { Loading, Empty, Err, panelStyles } from "./shared";

interface DesignProfile {
  primaryColor?: string; secondaryColor?: string; accentColor?: string;
  backgroundColor?: string; textColor?: string;
  headingFont?: string; bodyFont?: string; monoFont?: string;
  borderRadius?: string; spacing?: string;
  palette?: string[]; mood?: string; style?: string;
}

export function DesignPanel() {
  const { data, loading, error } = useFetch<DesignProfile>("/api/design");

  if (loading) return <Loading />;
  if (error) return <Empty message="No design profile yet — run an analysis to generate one" />;
  if (!data) return <Empty message="No design profile yet" />;

  const colors = [
    { label: "Primary", value: data.primaryColor },
    { label: "Secondary", value: data.secondaryColor },
    { label: "Accent", value: data.accentColor },
    { label: "Background", value: data.backgroundColor },
    { label: "Text", value: data.textColor },
  ].filter((c) => c.value);

  const fonts = [
    { label: "Heading", value: data.headingFont },
    { label: "Body", value: data.bodyFont },
    { label: "Mono", value: data.monoFont },
  ].filter((f) => f.value);

  return (
    <div style={panelStyles.container}>
      {colors.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={panelStyles.label}>Palette</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
            {colors.map(({ label, value }) => (
              <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ width: 36, height: 36, borderRadius: 4, background: value, border: "1px solid #eeeeee" }} />
                <span style={{ fontSize: 9, color: "#aaaaaa" }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {data.palette && data.palette.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={panelStyles.label}>Extended Palette</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
            {data.palette.map((color, i) => (
              <div key={i} style={{ width: 24, height: 24, borderRadius: 3, background: color, border: "1px solid #eeeeee" }} title={color} />
            ))}
          </div>
        </div>
      )}
      {fonts.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={panelStyles.label}>Typography</div>
          {fonts.map(({ label, value }) => (
            <div key={label} style={{ marginTop: 8 }}>
              <span style={{ fontSize: 10, color: "#aaaaaa" }}>{label} — </span>
              <span style={{ fontSize: 13, fontFamily: value, color: "#111111" }}>{value}</span>
            </div>
          ))}
        </div>
      )}
      {(data.mood || data.style) && (
        <div>
          <div style={panelStyles.label}>Attributes</div>
          {data.mood && <div style={{ fontSize: 12, color: "#555555" }}>Mood: {data.mood}</div>}
          {data.style && <div style={{ fontSize: 12, color: "#555555" }}>Style: {data.style}</div>}
        </div>
      )}
    </div>
  );
}
