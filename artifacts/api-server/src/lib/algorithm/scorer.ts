import type { AlgorithmInputs, Dimension, DimensionLevel, DimensionScore } from "./types";
import { ALL_DIMENSIONS } from "./types";

const DIMENSION_KEYWORDS: Record<Dimension, string[]> = {
  business: [
    "revenue", "profit", "market", "commercial", "business", "enterprise",
    "startup", "brand", "marketing", "sales", "funding", "investment",
    "strategy", "growth", "monetize", "product", "service", "client",
    "customer", "b2b", "b2c", "retail", "ecommerce", "finance", "budget",
    "pricing", "competition", "industry", "sector", "company", "corporate",
    "launch", "scale", "pitch", "investor", "startup", "venture",
  ],
  community: [
    "community", "nonprofit", "social", "volunteer", "grassroots", "local",
    "neighborhood", "organization", "network", "coalition", "cooperative",
    "collective", "mutual", "aid", "advocacy", "civic", "public", "people",
    "residents", "stakeholders", "engagement", "outreach", "partnership",
    "inclusion", "equity", "justice", "movement", "campaign", "mobilize",
    "solidarity", "support", "welfare", "wellbeing", "impact",
  ],
  cultural: [
    "culture", "art", "music", "heritage", "tradition", "diversity",
    "ethnic", "global", "international", "identity", "values", "belief",
    "ritual", "practice", "language", "expression", "narrative", "story",
    "mythology", "history", "indigenous", "diaspora", "multicultural",
    "intercultural", "worldview", "perspective", "philosophy", "spirituality",
    "religion", "ceremony", "festival", "custom", "norm",
  ],
  regional: [
    "regional", "local", "neighborhood", "district", "city", "state",
    "country", "geographic", "place", "location", "territory", "zone",
    "area", "urban", "rural", "suburban", "municipality", "borough",
    "county", "province", "region", "zone", "corridor", "block",
    "street", "landscape", "ecology", "climate", "geography", "map",
    "community", "address", "latitude", "longitude", "center",
  ],
  creative: [
    "design", "creative", "art", "visual", "audio", "video", "film",
    "photography", "writing", "literature", "performance", "theater",
    "dance", "poetry", "illustration", "animation", "media", "content",
    "storytelling", "craft", "maker", "fabricate", "build", "produce",
    "create", "innovate", "experiment", "prototype", "concept", "idea",
    "aesthetic", "style", "composition", "narrative", "expression",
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
  pdf: ["business", "community"],
  doc: ["business", "community"],
  image: ["creative", "cultural"],
  video: ["creative", "cultural"],
  audio: ["creative", "cultural"],
  text: ["community", "cultural"],
  url: ["business", "regional"],
  note: ["creative"],
};

const INTEGRATION_TYPE_DIMENSION: Record<string, Dimension[]> = {
  url: ["business", "regional"],
  rss: ["community", "cultural"],
  api: ["business", "creative"],
  database: ["business", "regional"],
};

const SECTOR_DIMENSION_BOOST: Record<string, Partial<Record<Dimension, number>>> = {
  nonprofit: { community: 2, cultural: 1 },
  arts: { creative: 2, cultural: 2 },
  music: { creative: 2, cultural: 1 },
  technology: { business: 2, creative: 1 },
  education: { community: 1, cultural: 1 },
  government: { regional: 2, community: 1 },
  healthcare: { community: 2, regional: 1 },
  retail: { business: 2, regional: 1 },
  finance: { business: 2 },
  media: { creative: 2, cultural: 1 },
  hospitality: { regional: 1, community: 1 },
  real_estate: { regional: 2, business: 1 },
  consulting: { business: 2, community: 1 },
  research: { cultural: 1, business: 1 },
};

function tagsToScore(tags: string[], weight = 1.0): Partial<Record<Dimension, number>> {
  const scores: Partial<Record<Dimension, number>> = {};
  for (const tag of tags) {
    const normalized = tag.toLowerCase().trim();
    for (const dim of ALL_DIMENSIONS) {
      if (DIMENSION_KEYWORDS[dim].some((kw) => normalized.includes(kw))) {
        scores[dim] = (scores[dim] ?? 0) + weight;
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

export function scoreDimensions(inputs: AlgorithmInputs): DimensionScore[] {
  const raw: Partial<Record<Dimension, number>> = {};
  const tagMap: Partial<Record<Dimension, Set<string>>> = {};

  function addTags(dim: Dimension, tags: string[]): void {
    if (!tagMap[dim]) tagMap[dim] = new Set();
    for (const t of tags) tagMap[dim]!.add(t);
  }

  if (inputs.identity) {
    const { sector, goals, strengths, interests, region } = inputs.identity;

    const allTags = [...goals, ...strengths, ...interests];
    const tagScores = tagsToScore(allTags, 1.5);
    mergeDimScores(raw, tagScores);
    for (const dim of ALL_DIMENSIONS) {
      if (tagScores[dim]) addTags(dim, allTags);
    }

    if (sector) {
      const key = sector.toLowerCase().replace(/\s+/g, "_");
      const boost = SECTOR_DIMENSION_BOOST[key];
      if (boost) {
        for (const [dim, val] of Object.entries(boost) as [Dimension, number][]) {
          raw[dim] = (raw[dim] ?? 0) + val;
          addTags(dim, [sector]);
        }
      } else {
        const sectorScore = tagsToScore([sector], 1.0);
        mergeDimScores(raw, sectorScore);
        for (const dim of ALL_DIMENSIONS) {
          if (sectorScore[dim]) addTags(dim, [sector]);
        }
      }
    }

    if (region) {
      raw.regional = (raw.regional ?? 0) + 2;
      addTags("regional", [region]);
    }
  }

  for (const fw of inputs.frameworks) {
    const dims = FRAMEWORK_TYPE_DIMENSION[fw.type] ?? [];
    for (const dim of dims) {
      raw[dim] = (raw[dim] ?? 0) + fw.weight * 2;
      addTags(dim, [fw.name, ...fw.tags]);
    }
    const tagScores = tagsToScore(fw.tags, fw.weight);
    mergeDimScores(raw, tagScores);
    for (const dim of ALL_DIMENSIONS) {
      if (tagScores[dim]) addTags(dim, fw.tags);
    }
  }

  for (const item of inputs.brainstorm) {
    const typeDims = BRAINSTORM_TYPE_DIMENSION[item.type] ?? [];
    for (const dim of typeDims) {
      raw[dim] = (raw[dim] ?? 0) + 1;
    }
    const tagScores = tagsToScore(item.tags, 1.0);
    mergeDimScores(raw, tagScores);
    for (const dim of ALL_DIMENSIONS) {
      if (tagScores[dim]) addTags(dim, item.tags);
    }
    if (item.dimensions) {
      for (const d of item.dimensions) {
        if (ALL_DIMENSIONS.includes(d as Dimension)) {
          raw[d as Dimension] = (raw[d as Dimension] ?? 0) + 1.5;
          addTags(d as Dimension, [d]);
        }
      }
    }
    const contentScore = tagsToScore(item.title.split(" "), 0.5);
    mergeDimScores(raw, contentScore);
  }

  for (const integration of inputs.integrations) {
    const typeDims = INTEGRATION_TYPE_DIMENSION[integration.type] ?? [];
    for (const dim of typeDims) {
      raw[dim] = (raw[dim] ?? 0) + 1;
      addTags(dim, [integration.type, integration.name]);
    }
    const tagScores = tagsToScore(integration.tags ?? [], 1.0);
    mergeDimScores(raw, tagScores);
  }

  const maxScore = Math.max(1, ...ALL_DIMENSIONS.map((d) => raw[d] ?? 0));

  return ALL_DIMENSIONS.map((dim) => {
    const score = raw[dim] ?? 0;
    const normalizedScore = score / maxScore;
    return {
      dimension: dim,
      score: Math.round(score * 100) / 100,
      normalizedScore: Math.round(normalizedScore * 100) / 100,
      contributingTags: Array.from(tagMap[dim] ?? new Set<string>()).slice(0, 10),
      level: levelFromNormalized(normalizedScore),
    };
  });
}
