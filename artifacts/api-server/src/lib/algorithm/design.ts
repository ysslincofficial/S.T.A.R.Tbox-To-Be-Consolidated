import type { AlgorithmInputs, DesignColor, DesignFont, DesignProfile, DimensionScore } from "./types";

interface DesignPalette {
  colors: DesignColor[];
  layout: string;
  aestheticTags: string[];
  inspirations: string[];
  fonts: DesignFont[];
  rationale: string;
}

const SECTOR_PALETTES: Record<string, DesignPalette> = {
  arts: {
    colors: [
      { hex: "#1A1A2E", name: "Deep Indigo", role: "primary" },
      { hex: "#E94560", name: "Vivid Rose", role: "accent" },
      { hex: "#F5F5F5", name: "Off White", role: "background" },
      { hex: "#4A4A6A", name: "Slate Purple", role: "secondary" },
      { hex: "#D4D4D4", name: "Light Gray", role: "neutral" },
    ],
    layout: "expressive-editorial",
    aestheticTags: ["bold", "expressive", "gallery-inspired", "high-contrast"],
    inspirations: ["Contemporary gallery spaces", "Independent art publications", "Street art culture"],
    fonts: [
      { name: "Playfair Display", category: "serif", rationale: "Authoritative and artistic — bridges editorial and fine art" },
      { name: "DM Sans", category: "sans-serif", rationale: "Clean companion for body text, balances the expressive serif" },
    ],
    rationale: "Arts sector identity calls for a gallery-inspired palette with strong contrast and expressive typography.",
  },
  music: {
    colors: [
      { hex: "#0D0D0D", name: "Blackout", role: "primary" },
      { hex: "#FF6B35", name: "Electric Orange", role: "accent" },
      { hex: "#1C1C1C", name: "Carbon", role: "background" },
      { hex: "#C8B8A2", name: "Warm Cream", role: "secondary" },
      { hex: "#3A3A3A", name: "Charcoal", role: "neutral" },
    ],
    layout: "immersive-dark",
    aestheticTags: ["bold", "immersive", "energetic", "nightlife", "performance"],
    inspirations: ["Concert posters", "Record label aesthetics", "Music festival branding"],
    fonts: [
      { name: "Space Grotesk", category: "sans-serif", rationale: "Technical yet characterful — feels like music production" },
      { name: "Bebas Neue", category: "display", rationale: "High-impact display for titles and event names" },
    ],
    rationale: "Music sector demands an immersive, high-energy identity rooted in performance and nightlife aesthetics.",
  },
  nonprofit: {
    colors: [
      { hex: "#2D6A4F", name: "Forest Green", role: "primary" },
      { hex: "#52B788", name: "Mint", role: "accent" },
      { hex: "#FAFAFA", name: "Warm White", role: "background" },
      { hex: "#40916C", name: "Emerald", role: "secondary" },
      { hex: "#E8F5E9", name: "Pale Sage", role: "neutral" },
    ],
    layout: "approachable-open",
    aestheticTags: ["warm", "trustworthy", "accessible", "community-oriented", "hopeful"],
    inspirations: ["Community bulletin boards", "Environmental organizations", "Social enterprise branding"],
    fonts: [
      { name: "Nunito", category: "sans-serif", rationale: "Friendly and approachable — communicates warmth and accessibility" },
      { name: "Lora", category: "serif", rationale: "Adds credibility and gravitas to mission-driven content" },
    ],
    rationale: "Nonprofit identity requires warmth, trust, and accessibility — colors and typography signal community care.",
  },
  technology: {
    colors: [
      { hex: "#0A192F", name: "Navy Night", role: "primary" },
      { hex: "#64FFDA", name: "Cyan Spark", role: "accent" },
      { hex: "#0D1B2A", name: "Deep Navy", role: "background" },
      { hex: "#8892B0", name: "Slate Blue", role: "secondary" },
      { hex: "#CCD6F6", name: "Mist", role: "neutral" },
    ],
    layout: "precision-grid",
    aestheticTags: ["precise", "technical", "modern", "data-driven", "minimal"],
    inspirations: ["Developer tools", "SaaS dashboards", "Technical documentation"],
    fonts: [
      { name: "Inter", category: "sans-serif", rationale: "Industry standard for technical interfaces — legible at all scales" },
      { name: "JetBrains Mono", category: "monospace", rationale: "Signals precision and technical depth" },
    ],
    rationale: "Technology identity demands precision, clarity, and a modern minimal aesthetic.",
  },
  education: {
    colors: [
      { hex: "#003566", name: "Oxford Blue", role: "primary" },
      { hex: "#FFC300", name: "Gold", role: "accent" },
      { hex: "#FFFFFF", name: "White", role: "background" },
      { hex: "#001D3D", name: "Midnight Blue", role: "secondary" },
      { hex: "#F0F4F8", name: "Cloud Gray", role: "neutral" },
    ],
    layout: "structured-academic",
    aestheticTags: ["authoritative", "trustworthy", "structured", "institutional", "clear"],
    inspirations: ["Academic institutions", "Research publications", "Educational platforms"],
    fonts: [
      { name: "Source Serif 4", category: "serif", rationale: "Academic credibility with modern readability" },
      { name: "Source Sans 3", category: "sans-serif", rationale: "Clean and highly legible for instructional content" },
    ],
    rationale: "Education identity requires authority, trust, and clarity — classic academic palette with modern execution.",
  },
};

const DIMENSION_COLOR_MODIFIERS: Partial<Record<string, { accent: string; name: string }>> = {
  community: { accent: "#52B788", name: "Community Green" },
  cultural: { accent: "#E94560", name: "Cultural Rose" },
  regional: { accent: "#F4A261", name: "Regional Amber" },
  creative: { accent: "#7B2FBE", name: "Creative Violet" },
  business: { accent: "#2563EB", name: "Business Blue" },
};

const REGIONAL_PALETTE_HINTS: Record<string, { primary: string; name: string }> = {
  africa: { primary: "#8B3A0F", name: "Terra Cotta" },
  asia: { primary: "#C0392B", name: "Eastern Red" },
  europe: { primary: "#2C3E50", name: "Continental Navy" },
  "latin america": { primary: "#1A6B3C", name: "Tropical Green" },
  "south america": { primary: "#1A6B3C", name: "Amazonian Green" },
  "north america": { primary: "#1B3A4B", name: "Great Lakes Blue" },
  "middle east": { primary: "#8B7355", name: "Desert Sand" },
  caribbean: { primary: "#0077B6", name: "Caribbean Blue" },
  oceania: { primary: "#0077B6", name: "Pacific Blue" },
};

function getDefaultPalette(): DesignPalette {
  return {
    colors: [
      { hex: "#1E293B", name: "Slate Dark", role: "primary" },
      { hex: "#3B82F6", name: "Blue", role: "accent" },
      { hex: "#F8FAFC", name: "Off White", role: "background" },
      { hex: "#475569", name: "Slate Medium", role: "secondary" },
      { hex: "#E2E8F0", name: "Light Slate", role: "neutral" },
    ],
    layout: "flexible-modular",
    aestheticTags: ["clean", "versatile", "professional", "structured"],
    inspirations: ["Modern editorial design", "Modular systems", "Information architecture"],
    fonts: [
      { name: "Inter", category: "sans-serif", rationale: "Highly legible and versatile across all screen sizes" },
      { name: "Fraunces", category: "serif", rationale: "Distinctive serif that adds personality to headings" },
    ],
    rationale: "A versatile foundation palette — refine by adding sector, cultural frameworks, and regional context.",
  };
}

export function generateDesignProfile(
  scores: DimensionScore[],
  inputs: AlgorithmInputs,
): DesignProfile {
  const now = new Date().toISOString();

  const sector = inputs.identity?.sector?.toLowerCase().replace(/\s+/g, "_") ?? "";
  const region = inputs.identity?.region?.toLowerCase() ?? "";

  let base: DesignPalette = SECTOR_PALETTES[sector] ?? getDefaultPalette();

  const colors = [...base.colors];
  const aestheticTags = [...base.aestheticTags];
  const inspirations = [...base.inspirations];
  let rationale = base.rationale;

  const strongDims = scores
    .filter((s) => s.level === "strong" || s.level === "moderate")
    .map((s) => s.dimension);

  for (const dim of strongDims) {
    const modifier = DIMENSION_COLOR_MODIFIERS[dim];
    if (modifier) {
      const accentIdx = colors.findIndex((c) => c.role === "accent");
      if (accentIdx >= 0 && !SECTOR_PALETTES[sector]) {
        colors[accentIdx] = { hex: modifier.accent, name: modifier.name, role: "accent" };
      }
      if (!aestheticTags.includes(dim)) {
        aestheticTags.push(dim + "-forward");
      }
    }
  }

  for (const [regionKey, hint] of Object.entries(REGIONAL_PALETTE_HINTS)) {
    if (region.includes(regionKey)) {
      if (!SECTOR_PALETTES[sector]) {
        const primaryIdx = colors.findIndex((c) => c.role === "primary");
        if (primaryIdx >= 0) {
          colors[primaryIdx] = { ...colors[primaryIdx], hex: hint.primary, name: hint.name };
        }
        inspirations.push(`${regionKey.charAt(0).toUpperCase() + regionKey.slice(1)} visual traditions`);
        rationale += ` Regional context (${region}) informs the primary color choice.`;
      }
      break;
    }
  }

  const culturalFrameworkTags = inputs.frameworks.flatMap((f) => f.tags).slice(0, 5);
  if (culturalFrameworkTags.length > 0) {
    aestheticTags.push(...culturalFrameworkTags.slice(0, 3));
    inspirations.push(`Cultural frameworks: ${inputs.frameworks.map((f) => f.name).join(", ")}`);
  }

  const creativeScore = scores.find((s) => s.dimension === "creative");
  if (creativeScore && (creativeScore.level === "strong")) {
    aestheticTags.push("expressive", "visually-rich");
    inspirations.push("Creative industry visual references");
  }

  const uniqueAesthetic = [...new Set(aestheticTags)];
  const uniqueInspirations = [...new Set(inspirations)];

  return {
    fonts: base.fonts,
    colorPalette: colors,
    layoutStyle: base.layout,
    aestheticTags: uniqueAesthetic,
    inspirationSources: uniqueInspirations,
    rationale,
    updatedAt: now,
  };
}
