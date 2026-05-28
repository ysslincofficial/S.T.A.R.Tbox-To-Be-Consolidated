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
    "community", "nonprofit", "social impact", "volunteer", "grassroots",
    "neighborhood", "organization", "network", "coalition", "cooperative",
    "collective", "mutual aid", "advocacy", "civic", "public", "residents",
    "stakeholders", "engagement", "outreach", "partnership",
    "inclusion", "equity", "justice", "movement", "campaign", "mobilize",
    "solidarity", "support", "welfare", "wellbeing", "philanthropy",
    "donation", "grant", "foundation",
  ],
  cultural: [
    "culture", "heritage", "tradition", "diversity",
    "ethnic", "global", "international", "identity", "values", "belief",
    "ritual", "practice", "language", "expression", "narrative", "story",
    "mythology", "history", "indigenous", "diaspora", "multicultural",
    "intercultural", "worldview", "perspective", "philosophy", "spirituality",
    "religion", "ceremony", "festival", "custom", "anthropology",
    "sociology", "ethnography", "museum",
  ],
  regional: [
    "regional", "neighborhood", "district", "city", "state",
    "country", "geographic", "place", "location", "territory",
    "area", "urban", "rural", "suburban", "municipality", "borough",
    "county", "province", "corridor",
    "landscape", "ecology", "climate", "geography",
    "latitude", "longitude", "ward", "precinct",
    "metropolitan", "downtown", "waterfront", "coastline",
  ],
  creative: [
    "design", "creative", "visual", "audio", "video", "film",
    "photography", "writing", "literature", "performance", "theater",
    "dance", "poetry", "illustration", "animation", "media", "content",
    "storytelling", "craft", "maker", "fabricate", "produce",
    "innovate", "experiment", "prototype", "concept",
    "aesthetic", "style", "composition",
    "installation", "sculpture", "painting", "drawing", "textile",
    "fashion", "architecture", "typography", "branding", "exhibition",
  ],
};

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

function recencyMultiplier(createdAt: string): number {
  const age = Date.now() - new Date(createdAt).getTime();
  const days = age / (1000 * 60 * 60 * 24);
  if (days <= 7) return 1.5;
  if (days <= 30) return 1.2;
  if (days <= 90) return 1.0;
  return 0.85;
}

function keywordScore(
  text: string,
  dim: Dimension,
  weight = 1.0,
): number {
  const lower = text.toLowerCase();
  let score = 0;

  for (const kw of DIMENSION_KEYWORDS[dim]) {
    // Whole-word matching to avoid "art" in "market"
    const regex = new RegExp(`\\b${kw}\\b`, "i");
    if (regex.test(lower)) {
      score += weight;
    }
  }

  for (const phrase of DIMENSION_PHRASES[dim]) {
    if (lower.includes(phrase)) {
      score += weight * 2;
    }
  }

  return score;
}

type SourceTracker = Partial<Record<Dimension, Set<string>>>;

function trackSource(tracker: SourceTracker, dim: Dimension, sourceType: string): void {
  if (!tracker[dim]) tracker[dim] = new Set();
  tracker[dim]!.add(sourceType);
}

export function scoreDimensions(inputs: AlgorithmInputs): DimensionScore[] {
  const raw: Partial<Record<Dimension, number>> = {};
  const interactionCount: Partial<Record<Dimension, number>> = {};
  const tagMap: Partial<Record<Dimension, Set<string>>> = {};
  const sourceTracker: SourceTracker = {};

  function addScore(dim: Dimension, amount: number): void {
    raw[dim] = (raw[dim] ?? 0) + amount;
  }

  function addInteraction(dim: Dimension): void {
    interactionCount[dim] = (interactionCount[dim] ?? 0) + 1;
  }

  function addTag(dim: Dimension, tag: string): void {
    if (!tagMap[dim]) tagMap[dim] = new Set();
    tagMap[dim]!.add(tag);
  }

  // -------------------------------------------------------------------------
  // Identity — sector boost and region signal
  // -------------------------------------------------------------------------
  if (inputs.identity) {
    const { sector, goals, strengths, interests, region } = inputs.identity;
    const allText = [...goals, ...strengths, ...interests].join(" ");

    for (const dim of ALL_DIMENSIONS) {
      const s = keywordScore(allText, dim, 1.0);
      if (s > 0) {
        addScore(dim, s);
        trackSource(sourceTracker, dim, "identity");
        for (const t of [...goals, ...strengths, ...interests]) addTag(dim, t);
      }
    }

    if (sector) {
      const key = sector.toLowerCase().replace(/[\s-]+/g, "_");
      const boost = SECTOR_DIMENSION_BOOST[key];
      if (boost) {
        for (const [dim, val] of Object.entries(boost) as [Dimension, number][]) {
          addScore(dim, val);
          addTag(dim, sector);
          trackSource(sourceTracker, dim, "identity:sector");
        }
      }
    }

    if (region && region.toLowerCase() !== "global") {
      addScore("regional", 2);
      addTag("regional", region);
      trackSource(sourceTracker, "regional", "identity:region");
    }
  }

  // -------------------------------------------------------------------------
  // Cultural frameworks
  // -------------------------------------------------------------------------
  for (const fw of inputs.frameworks) {
    const dims = FRAMEWORK_TYPE_DIMENSION[fw.type] ?? [];
    for (const dim of dims) {
      addScore(dim, fw.weight * 2);
      addInteraction(dim);
      addTag(dim, fw.name);
      trackSource(sourceTracker, dim, `framework:${fw.type}`);
    }
    const tagText = fw.tags.join(" ");
    for (const dim of ALL_DIMENSIONS) {
      const s = keywordScore(tagText, dim, fw.weight * 0.5);
      if (s > 0) {
        addScore(dim, s);
        for (const t of fw.tags) addTag(dim, t);
        trackSource(sourceTracker, dim, `framework:${fw.type}`);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Brainstorm items — explicit dimension tags are the primary interaction signal
  // -------------------------------------------------------------------------
  for (const item of inputs.brainstorm) {
    const recency = recencyMultiplier(item.createdAt);

    // PRIMARY: explicit dimension assignments — this is the direct interaction signal
    if (item.dimensions && item.dimensions.length > 0) {
      for (const d of item.dimensions) {
        if (ALL_DIMENSIONS.includes(d as Dimension)) {
          const dim = d as Dimension;
          addScore(dim, 4 * recency);   // high weight — user explicitly chose this
          addInteraction(dim);
          addTag(dim, d);
          trackSource(sourceTracker, dim, "brainstorm:explicit");
        }
      }
    }

    // SECONDARY: media type affinity (softer signal)
    const typeDims = BRAINSTORM_TYPE_DIMENSION[item.type] ?? [];
    for (const dim of typeDims) {
      addScore(dim, 0.5 * recency);
      trackSource(sourceTracker, dim, `brainstorm:${item.type}`);
    }

    // SECONDARY: keyword matching on tags (theme discovery)
    const tagText = item.tags.join(" ");
    for (const dim of ALL_DIMENSIONS) {
      const s = keywordScore(tagText, dim, 0.8 * recency);
      if (s > 0) {
        addScore(dim, s);
        for (const t of item.tags) addTag(dim, t);
        trackSource(sourceTracker, dim, "brainstorm:tags");
      }
    }

    // TERTIARY: title keywords (discovery signal, lower weight)
    for (const dim of ALL_DIMENSIONS) {
      const s = keywordScore(item.title, dim, 0.4 * recency);
      if (s > 0) addScore(dim, s);
    }

    // TERTIARY: content keywords (capped at 200 words)
    if (item.content) {
      const contentSample = item.content.split(/\s+/).slice(0, 200).join(" ");
      for (const dim of ALL_DIMENSIONS) {
        const s = keywordScore(contentSample, dim, 0.2 * recency);
        if (s > 0) addScore(dim, s);
      }
    }

    // Enrichment tags (from URL fetch/RSS)
    if (item.enrichment?.extractedTags?.length) {
      const enrichText = item.enrichment.extractedTags.join(" ");
      for (const dim of ALL_DIMENSIONS) {
        const s = keywordScore(enrichText, dim, 0.6 * recency);
        if (s > 0) {
          addScore(dim, s);
          for (const t of item.enrichment.extractedTags) addTag(dim, t);
          trackSource(sourceTracker, dim, "brainstorm:enriched");
        }
      }
    }

    // Entity places → regional
    if (item.enrichment?.entities?.places?.length) {
      addScore("regional", item.enrichment.entities.places.length * 0.5 * recency);
      for (const p of item.enrichment.entities.places) addTag("regional", p);
      trackSource(sourceTracker, "regional", "brainstorm:entity-places");
    }
  }

  // -------------------------------------------------------------------------
  // Integrations — connected sources signal ongoing engagement
  // -------------------------------------------------------------------------
  for (const integration of inputs.integrations) {
    const recency = recencyMultiplier(integration.createdAt);
    const authority = integration.enrichment?.authorityScore ?? 1.0;
    const freshness = integration.enrichment?.freshnessScore ?? 0.0;

    // Only weight unsynced integrations lightly — they haven't contributed data yet
    const synced = integration.lastSynced !== null;
    const effectiveWeight = synced
      ? authority * (0.5 + freshness * 0.5) * recency
      : 0.2 * recency;

    const typeDims = INTEGRATION_TYPE_DIMENSION[integration.type] ?? [];
    for (const dim of typeDims) {
      addScore(dim, effectiveWeight);
      addInteraction(dim);
      addTag(dim, integration.type);
      trackSource(sourceTracker, dim, `integration:${integration.type}`);
    }

    if (synced && integration.tags?.length) {
      const tagText = integration.tags.join(" ");
      for (const dim of ALL_DIMENSIONS) {
        const s = keywordScore(tagText, dim, 0.8 * authority * recency);
        if (s > 0) {
          addScore(dim, s);
          for (const t of integration.tags) addTag(dim, t);
          trackSource(sourceTracker, dim, `integration:tags`);
        }
      }
    }

    if (integration.enrichment?.entities?.places?.length) {
      addScore("regional",
        integration.enrichment.entities.places.length * 0.4 * authority * recency);
      for (const p of integration.enrichment.entities.places) addTag("regional", p);
      trackSource(sourceTracker, "regional", "integration:entity-places");
    }

    if (integration.enrichment?.categories?.length) {
      const catText = integration.enrichment.categories.join(" ");
      for (const dim of ALL_DIMENSIONS) {
        const s = keywordScore(catText, dim, 0.6 * recency);
        if (s > 0) addScore(dim, s);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Cross-source confirmation bonus
  // -------------------------------------------------------------------------
  for (const dim of ALL_DIMENSIONS) {
    const sources = sourceTracker[dim];
    if (sources && sources.size >= 2) {
      const bonus = Math.min(1.4, 1 + (sources.size - 1) * 0.1);
      raw[dim] = (raw[dim] ?? 0) * bonus;
    }
  }

  // -------------------------------------------------------------------------
  // Determine levels — hybrid of absolute interaction count + relative score
  // -------------------------------------------------------------------------
  const maxScore = Math.max(1, ...ALL_DIMENSIONS.map((d) => raw[d] ?? 0));

  return ALL_DIMENSIONS.map((dim) => {
    const score = raw[dim] ?? 0;
    const interactions = interactionCount[dim] ?? 0;
    const normalizedScore = score / maxScore;

    // Level reflects both interaction count (absolute) and relative score
    // Absent if no meaningful engagement at all
    let level: DimensionLevel;
    if (score === 0 || (interactions === 0 && normalizedScore < 0.1)) {
      level = "absent";
    } else if (interactions >= 4 && normalizedScore >= 0.5) {
      level = "strong";
    } else if (interactions >= 2 || normalizedScore >= 0.4) {
      level = "moderate";
    } else if (interactions >= 1 || normalizedScore >= 0.15) {
      level = "weak";
    } else {
      level = "absent";
    }

    return {
      dimension: dim,
      score: Math.round(score * 100) / 100,
      normalizedScore: Math.round(normalizedScore * 100) / 100,
      contributingTags: Array.from(tagMap[dim] ?? new Set<string>()).slice(0, 12),
      level,
      confirmedByMultipleSources: (sourceTracker[dim]?.size ?? 0) >= 2,
    };
  });
}
