import type { AlgorithmInputs, Dimension, DimensionLevel, DimensionScore } from "./types";
import { ALL_DIMENSIONS } from "./types";

const DIMENSION_KEYWORDS: Record<Dimension, string[]> = {
  business: [
    "revenue", "profit", "market", "commercial", "business", "enterprise",
    "startup", "brand", "marketing", "sales", "funding", "investment",
    "strategy", "growth", "monetize", "product", "service", "client",
    "customer", "b2b", "b2c", "retail", "ecommerce", "finance", "budget",
    "pricing", "competition", "industry", "sector", "company", "corporate",
    "launch", "scale", "pitch", "investor", "venture", "entrepreneur",
    "economic", "commerce", "trade", "supply", "demand", "capital", "assets",
  ],
  community: [
    "community", "nonprofit", "social", "volunteer", "grassroots", "local",
    "neighborhood", "organization", "network", "coalition", "cooperative",
    "collective", "mutual", "aid", "advocacy", "civic", "public", "people",
    "residents", "stakeholders", "engagement", "outreach", "partnership",
    "inclusion", "equity", "justice", "movement", "campaign", "mobilize",
    "solidarity", "support", "welfare", "wellbeing", "impact", "service",
    "nonprofit", "philanthropy", "donation", "grant", "foundation", "trust",
  ],
  cultural: [
    "culture", "art", "music", "heritage", "tradition", "diversity",
    "ethnic", "global", "international", "identity", "values", "belief",
    "ritual", "practice", "language", "expression", "narrative", "story",
    "mythology", "history", "indigenous", "diaspora", "multicultural",
    "intercultural", "worldview", "perspective", "philosophy", "spirituality",
    "religion", "ceremony", "festival", "custom", "norm", "cultural",
    "anthropology", "sociology", "ethnography", "heritage", "museum",
  ],
  regional: [
    "regional", "local", "neighborhood", "district", "city", "state",
    "country", "geographic", "place", "location", "territory", "zone",
    "area", "urban", "rural", "suburban", "municipality", "borough",
    "county", "province", "region", "zone", "corridor", "block",
    "street", "landscape", "ecology", "climate", "geography", "map",
    "address", "latitude", "longitude", "center", "ward", "precinct",
    "metropolitan", "downtown", "uptown", "waterfront", "coastline",
  ],
  creative: [
    "design", "creative", "art", "visual", "audio", "video", "film",
    "photography", "writing", "literature", "performance", "theater",
    "dance", "poetry", "illustration", "animation", "media", "content",
    "storytelling", "craft", "maker", "fabricate", "build", "produce",
    "create", "innovate", "experiment", "prototype", "concept", "idea",
    "aesthetic", "style", "composition", "narrative", "expression",
    "installation", "sculpture", "painting", "drawing", "textile",
    "fashion", "architecture", "typography", "branding", "exhibition",
  ],
};

// Multi-word phrases that score 2x a single keyword match
const DIMENSION_PHRASES: Record<Dimension, string[]> = {
  business: [
    "business model", "revenue stream", "market research", "go to market",
    "product market fit", "venture capital", "business development",
    "financial plan", "value proposition", "competitive advantage",
  ],
  community: [
    "community engagement", "community development", "social impact",
    "civic engagement", "grassroots organizing", "mutual aid network",
    "community benefit", "public health", "social service",
  ],
  cultural: [
    "cultural heritage", "arts education", "cultural identity",
    "cultural exchange", "cultural competency", "artistic expression",
    "cultural preservation", "multicultural education",
  ],
  regional: [
    "place based", "local economy", "urban planning", "regional development",
    "economic geography", "neighborhood revitalization", "local government",
  ],
  creative: [
    "creative direction", "visual identity", "content creation",
    "creative process", "artistic vision", "design thinking",
    "creative economy", "performing arts", "visual arts",
  ],
};

const FRAMEWORK_TYPE_DIMENSION: Record<string, Dimension[]> = {
  regional: ["regional", "community"],
  industry: ["business"],
  community: ["community", "cultural"],
  creative: ["creative"],
  mindset: ["cultural", "creative"],
  global: ["cultural", "regional"],
};

const BRAINSTORM_TYPE_DIMENSION: Record<string, Dimension[]> = {
  pdf:   ["business", "community"],
  doc:   ["business", "community"],
  image: ["creative", "cultural"],
  video: ["creative", "cultural"],
  audio: ["creative", "cultural"],
  text:  ["community", "cultural"],
  url:   ["business", "regional"],
  note:  ["creative"],
};

const INTEGRATION_TYPE_DIMENSION: Record<string, Dimension[]> = {
  url:      ["business", "regional"],
  rss:      ["community", "cultural"],
  api:      ["business", "creative"],
  database: ["business", "regional"],
  youtube:  ["creative", "cultural"],
  github:   ["business", "creative"],
  podcast:  ["community", "creative"],
  academic: ["cultural", "community"],
};

const SECTOR_DIMENSION_BOOST: Record<string, Partial<Record<Dimension, number>>> = {
  nonprofit:   { community: 2, cultural: 1 },
  arts:        { creative: 2, cultural: 2 },
  music:       { creative: 2, cultural: 1 },
  technology:  { business: 2, creative: 1 },
  education:   { community: 1, cultural: 1 },
  government:  { regional: 2, community: 1 },
  healthcare:  { community: 2, regional: 1 },
  retail:      { business: 2, regional: 1 },
  finance:     { business: 2 },
  media:       { creative: 2, cultural: 1 },
  hospitality: { regional: 1, community: 1 },
  real_estate: { regional: 2, business: 1 },
  consulting:  { business: 2, community: 1 },
  research:    { cultural: 1, business: 1 },
  community:   { community: 3, regional: 1 },
  social:      { community: 2, cultural: 1 },
  environment: { regional: 2, community: 1 },
  academic:    { cultural: 2, community: 1 },
  journalism:  { community: 1, creative: 1, cultural: 1 },
};

function tagsToScore(
  tags: string[],
  weight = 1.0,
  authorityMultiplier = 1.0,
): Partial<Record<Dimension, number>> {
  const scores: Partial<Record<Dimension, number>> = {};
  const combined = tags.join(" ").toLowerCase();

  for (const dim of ALL_DIMENSIONS) {
    // Single keyword matches
    for (const kw of DIMENSION_KEYWORDS[dim]) {
      if (combined.includes(kw)) {
        scores[dim] = (scores[dim] ?? 0) + weight * authorityMultiplier;
      }
    }

    // Phrase matches (2x single keyword weight)
    for (const phrase of DIMENSION_PHRASES[dim]) {
      if (combined.includes(phrase)) {
        scores[dim] = (scores[dim] ?? 0) + weight * 2 * authorityMultiplier;
      }
    }
  }

  return scores;
}

function mergeDimScores(
  target: Partial<Record<Dimension, number>>,
  source: Partial<Record<Dimension, number>>,
): void {
  for (const dim of ALL_DIMENSIONS) {
    if (source[dim] !== undefined) {
      target[dim] = (target[dim] ?? 0) + source[dim]!;
    }
  }
}

function levelFromNormalized(norm: number): DimensionLevel {
  if (norm >= 0.66) return "strong";
  if (norm >= 0.33) return "moderate";
  if (norm > 0) return "weak";
  return "absent";
}

// Track per-dimension source type counts for confirmation bonus
type SourceTracker = Partial<Record<Dimension, Set<string>>>;

function trackSource(tracker: SourceTracker, dim: Dimension, sourceType: string): void {
  if (!tracker[dim]) tracker[dim] = new Set();
  tracker[dim]!.add(sourceType);
}

export function scoreDimensions(inputs: AlgorithmInputs): DimensionScore[] {
  const raw: Partial<Record<Dimension, number>> = {};
  const tagMap: Partial<Record<Dimension, Set<string>>> = {};
  const sourceTracker: SourceTracker = {};

  function addTags(dim: Dimension, tags: string[]): void {
    if (!tagMap[dim]) tagMap[dim] = new Set();
    for (const t of tags) tagMap[dim]!.add(t);
  }

  // --- Identity (auto-built) ---
  if (inputs.identity) {
    const { sector, goals, strengths, interests, region } = inputs.identity;
    const allTags = [...goals, ...strengths, ...interests];
    const tagScores = tagsToScore(allTags, 1.5);
    mergeDimScores(raw, tagScores);
    for (const dim of ALL_DIMENSIONS) {
      if (tagScores[dim]) {
        addTags(dim, allTags);
        trackSource(sourceTracker, dim, "identity");
      }
    }

    if (sector) {
      const key = sector.toLowerCase().replace(/[\s-]+/g, "_");
      const boost = SECTOR_DIMENSION_BOOST[key];
      if (boost) {
        for (const [dim, val] of Object.entries(boost) as [Dimension, number][]) {
          raw[dim] = (raw[dim] ?? 0) + val;
          addTags(dim, [sector]);
          trackSource(sourceTracker, dim, "identity:sector");
        }
      } else {
        const sectorScore = tagsToScore([sector], 1.0);
        mergeDimScores(raw, sectorScore);
        for (const dim of ALL_DIMENSIONS) {
          if (sectorScore[dim]) {
            addTags(dim, [sector]);
            trackSource(sourceTracker, dim, "identity:sector");
          }
        }
      }
    }

    if (region) {
      raw.regional = (raw.regional ?? 0) + 2;
      addTags("regional", [region]);
      trackSource(sourceTracker, "regional", "identity:region");
    }
  }

  // --- Cultural frameworks (auto-derived) ---
  for (const fw of inputs.frameworks) {
    const dims = FRAMEWORK_TYPE_DIMENSION[fw.type] ?? [];
    for (const dim of dims) {
      raw[dim] = (raw[dim] ?? 0) + fw.weight * 2;
      addTags(dim, [fw.name, ...fw.tags]);
      trackSource(sourceTracker, dim, `framework:${fw.type}`);
    }
    const tagScores = tagsToScore(fw.tags, fw.weight);
    mergeDimScores(raw, tagScores);
    for (const dim of ALL_DIMENSIONS) {
      if (tagScores[dim]) {
        addTags(dim, fw.tags);
        trackSource(sourceTracker, dim, `framework:${fw.type}`);
      }
    }
  }

  // --- Brainstorm items ---
  for (const item of inputs.brainstorm) {
    const typeDims = BRAINSTORM_TYPE_DIMENSION[item.type] ?? [];
    for (const dim of typeDims) {
      raw[dim] = (raw[dim] ?? 0) + 1;
      trackSource(sourceTracker, dim, `brainstorm:${item.type}`);
    }

    const tagScores = tagsToScore(item.tags, 1.0);
    mergeDimScores(raw, tagScores);
    for (const dim of ALL_DIMENSIONS) {
      if (tagScores[dim]) {
        addTags(dim, item.tags);
        trackSource(sourceTracker, dim, "brainstorm:tags");
      }
    }

    // Explicit dimension overrides
    if (item.dimensions) {
      for (const d of item.dimensions) {
        if (ALL_DIMENSIONS.includes(d as Dimension)) {
          raw[d as Dimension] = (raw[d as Dimension] ?? 0) + 1.5;
          addTags(d as Dimension, [d]);
          trackSource(sourceTracker, d as Dimension, "brainstorm:explicit");
        }
      }
    }

    // Title words contribute at 0.5x
    const titleScore = tagsToScore(item.title.split(" "), 0.5);
    mergeDimScores(raw, titleScore);

    // Content text at 0.3x
    if (item.content) {
      const contentScore = tagsToScore(
        item.content.split(/\s+/).slice(0, 100),
        0.3,
      );
      mergeDimScores(raw, contentScore);
    }

    // Enrichment-extracted tags (auto-fetched URL content)
    if (item.enrichment?.extractedTags?.length) {
      const enrichScore = tagsToScore(item.enrichment.extractedTags, 0.8);
      mergeDimScores(raw, enrichScore);
      for (const dim of ALL_DIMENSIONS) {
        if (enrichScore[dim]) {
          addTags(dim, item.enrichment.extractedTags);
          trackSource(sourceTracker, dim, "brainstorm:enriched");
        }
      }
    }

    // Entity places → regional signal
    if (item.enrichment?.entities?.places?.length) {
      raw.regional = (raw.regional ?? 0) + item.enrichment.entities.places.length * 0.5;
      addTags("regional", item.enrichment.entities.places);
      trackSource(sourceTracker, "regional", "brainstorm:entity-places");
    }
  }

  // --- Integrations ---
  for (const integration of inputs.integrations) {
    const typeDims = INTEGRATION_TYPE_DIMENSION[integration.type] ?? [];
    const authorityMultiplier = integration.enrichment?.authorityScore ?? 1.0;
    const freshnessMultiplier = integration.enrichment?.freshnessScore ?? 0.5;
    const effectiveWeight = authorityMultiplier * (0.5 + freshnessMultiplier * 0.5);

    for (const dim of typeDims) {
      raw[dim] = (raw[dim] ?? 0) + effectiveWeight;
      addTags(dim, [integration.type, integration.name]);
      trackSource(sourceTracker, dim, `integration:${integration.type}`);
    }

    const tagScores = tagsToScore(
      integration.tags ?? [],
      1.0,
      authorityMultiplier,
    );
    mergeDimScores(raw, tagScores);
    for (const dim of ALL_DIMENSIONS) {
      if (tagScores[dim]) {
        addTags(dim, integration.tags ?? []);
        trackSource(sourceTracker, dim, `integration:${integration.type}`);
      }
    }

    // Entity places → regional signal
    if (integration.enrichment?.entities?.places?.length) {
      raw.regional = (raw.regional ?? 0) +
        integration.enrichment.entities.places.length * 0.4 * authorityMultiplier;
      addTags("regional", integration.enrichment.entities.places);
      trackSource(sourceTracker, "regional", "integration:entity-places");
    }

    // Categories from RSS/JSON-LD
    if (integration.enrichment?.categories?.length) {
      const catScore = tagsToScore(integration.enrichment.categories, 0.8);
      mergeDimScores(raw, catScore);
    }
  }

  // --- Cross-input confirmation bonus ---
  // If ≥2 independent source types both contribute to the same dimension,
  // multiply that dimension's score by 1.2 (up to 2 layers)
  for (const dim of ALL_DIMENSIONS) {
    const sources = sourceTracker[dim];
    if (sources && sources.size >= 2) {
      const bonus = Math.min(1.4, 1 + (sources.size - 1) * 0.1);
      raw[dim] = (raw[dim] ?? 0) * bonus;
    }
  }

  const maxScore = Math.max(1, ...ALL_DIMENSIONS.map((d) => raw[d] ?? 0));

  return ALL_DIMENSIONS.map((dim) => {
    const score = raw[dim] ?? 0;
    const normalizedScore = score / maxScore;
    const sources = sourceTracker[dim];
    return {
      dimension: dim,
      score: Math.round(score * 100) / 100,
      normalizedScore: Math.round(normalizedScore * 100) / 100,
      contributingTags: Array.from(tagMap[dim] ?? new Set<string>()).slice(0, 12),
      level: levelFromNormalized(normalizedScore),
      confirmedByMultipleSources: (sources?.size ?? 0) >= 2,
    };
  });
}
