/**
 * Analysis insights layer — computes meta-signals on top of the core dimension scores.
 * Covers: confidence, coherence, coverage density, momentum, tag co-occurrence,
 * contradiction detection, cross-input confirmation bonus, and source diversity.
 */

import type { AlgorithmInputs, Dimension, DimensionScore } from "./types";
import { ALL_DIMENSIONS } from "./types";

export interface TagCoOccurrence {
  tagA: string;
  tagB: string;
  count: number;
}

export interface DimensionInsight {
  dimension: Dimension;
  inputCount: number;       // how many distinct inputs contribute
  sourceTypes: string[];    // distinct input types (brainstorm, integration, framework)
  topTags: string[];
  confirmed: boolean;       // ≥2 independent sources agree
  contradicted: boolean;    // opposing signals detected
}

export interface AnalysisInsights {
  confidence: number;           // 0–1: how much data backs the analysis
  confidenceLabel: "high" | "medium" | "low" | "insufficient";
  coherence: number;            // 0–1: how consistently all inputs point the same way
  coherenceLabel: "strong" | "moderate" | "mixed" | "fragmented";
  momentum: number;             // 0–1: recency of input additions
  momentumLabel: "active" | "steady" | "stale";
  sourceDiversity: number;      // 0–1: variety of input types and domains
  coverageDensity: Partial<Record<Dimension, number>>;   // inputs per dimension
  dimensionInsights: DimensionInsight[];
  tagCoOccurrence: TagCoOccurrence[];       // top 20 pairs
  allTags: { tag: string; count: number }[]; // full tag cloud, sorted by frequency
  namedEntitySummary: {
    totalPeople: number;
    totalOrganizations: number;
    totalPlaces: number;
    topPlaces: string[];
    topOrganizations: string[];
  };
  computedAt: string;
}

function clamp(n: number): number {
  return Math.max(0, Math.min(1, n));
}

// Opposing dimension pairs — if both ends are strong, that's a contradiction signal
const OPPOSING_PAIRS: [Dimension, Dimension][] = [
  ["business", "community"],   // highly commercial vs highly community-centric can conflict
  ["regional", "cultural"],    // sometimes hyper-local vs global-cultural tension
];

export function computeInsights(
  inputs: AlgorithmInputs,
  scores: DimensionScore[],
): AnalysisInsights {
  const now = new Date().toISOString();

  const brainstorm = inputs.brainstorm;
  const integrations = inputs.integrations;
  const frameworks = inputs.frameworks;

  // -------------------------------------------------------------------------
  // Confidence: based on total inputs + diversity of types
  // -------------------------------------------------------------------------
  const totalInputs = brainstorm.length + integrations.length;
  const hasFrameworks = frameworks.length > 0;
  const hasIdentity = inputs.identity !== null;

  // Score: 0 inputs = 0, 20+ inputs = 1.0
  const rawConfidence =
    clamp(totalInputs / 20) * 0.6 +
    (hasFrameworks ? 0.2 : 0) +
    (hasIdentity ? 0.2 : 0);

  let confidenceLabel: AnalysisInsights["confidenceLabel"];
  if (rawConfidence >= 0.7) confidenceLabel = "high";
  else if (rawConfidence >= 0.4) confidenceLabel = "medium";
  else if (rawConfidence >= 0.1) confidenceLabel = "low";
  else confidenceLabel = "insufficient";

  // -------------------------------------------------------------------------
  // Coherence: how much do all inputs agree in terms of dimension coverage?
  // High coherence = several inputs strengthen the same dimensions.
  // Low coherence = inputs scatter across very different directions.
  // -------------------------------------------------------------------------
  const dimensionInputCounts: Record<Dimension, number> = {
    business: 0, community: 0, cultural: 0, regional: 0, creative: 0,
  };

  for (const item of brainstorm) {
    for (const tag of item.tags) {
      const lower = tag.toLowerCase();
      for (const dim of ALL_DIMENSIONS) {
        if (lower.includes(dim)) dimensionInputCounts[dim]++;
      }
    }
  }
  for (const integ of integrations) {
    for (const tag of integ.tags ?? []) {
      const lower = tag.toLowerCase();
      for (const dim of ALL_DIMENSIONS) {
        if (lower.includes(dim)) dimensionInputCounts[dim]++;
      }
    }
  }

  const dimCounts = ALL_DIMENSIONS.map((d) => dimensionInputCounts[d]);
  const maxDimCount = Math.max(1, ...dimCounts);
  const nonZeroDims = dimCounts.filter((c) => c > 0).length;

  // Coherence = coverage concentrated (high max, few active dims) vs scattered (many active)
  // Perfect coherence = all inputs point to same dim. 0 = completely scattered.
  const maxDimIdx = dimCounts.indexOf(Math.max(...dimCounts));
  const coherenceRaw = nonZeroDims === 0
    ? 0.5 // no data = neutral
    : clamp(1 - (nonZeroDims - 1) / 4 * 0.5 + (dimCounts[maxDimIdx] / maxDimCount) * 0.2);

  let coherenceLabel: AnalysisInsights["coherenceLabel"];
  if (coherenceRaw >= 0.75) coherenceLabel = "strong";
  else if (coherenceRaw >= 0.5) coherenceLabel = "moderate";
  else if (coherenceRaw >= 0.25) coherenceLabel = "mixed";
  else coherenceLabel = "fragmented";

  // -------------------------------------------------------------------------
  // Momentum: how recent are the inputs?
  // -------------------------------------------------------------------------
  const allDates = [
    ...brainstorm.map((i) => i.createdAt),
    ...integrations.map((i) => i.createdAt),
  ]
    .filter(Boolean)
    .map((d) => new Date(d).getTime())
    .filter((t) => !isNaN(t));

  let momentumLabel: AnalysisInsights["momentumLabel"] = "stale";
  let momentum = 0;

  if (allDates.length > 0) {
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
    const recentCount = allDates.filter((d) => d >= sevenDaysAgo).length;
    const monthCount = allDates.filter((d) => d >= thirtyDaysAgo).length;

    momentum = clamp(recentCount / 5 * 0.7 + monthCount / 15 * 0.3);
    if (recentCount >= 3) momentumLabel = "active";
    else if (monthCount >= 5) momentumLabel = "steady";
    else momentumLabel = "stale";
  }

  // -------------------------------------------------------------------------
  // Source diversity: how many different input types + domain types are there?
  // -------------------------------------------------------------------------
  const inputTypes = new Set<string>([
    ...brainstorm.map((i) => `brainstorm:${i.type}`),
    ...integrations.map((i) => `integration:${i.type}`),
    ...(frameworks.length > 0 ? ["framework"] : []),
  ]);
  const sourceDiversity = clamp(inputTypes.size / 8);

  // -------------------------------------------------------------------------
  // Coverage density: number of distinct inputs that contribute per dimension
  // -------------------------------------------------------------------------
  const coverageDensity: Partial<Record<Dimension, number>> = {};
  for (const score of scores) {
    coverageDensity[score.dimension] = score.contributingTags.length;
  }

  // -------------------------------------------------------------------------
  // Tag co-occurrence
  // -------------------------------------------------------------------------
  const allItemTags: string[][] = [
    ...brainstorm.map((i) => i.tags),
    ...integrations.map((i) => i.tags ?? []),
    ...frameworks.map((f) => f.tags),
  ].filter((tags) => tags.length > 0);

  const pairCounts = new Map<string, number>();
  for (const tags of allItemTags) {
    const unique = [...new Set(tags.map((t) => t.toLowerCase()))];
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        const key = [unique[i], unique[j]].sort().join("|||");
        pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
      }
    }
  }

  const tagCoOccurrence: TagCoOccurrence[] = [...pairCounts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([key, count]) => {
      const [tagA, tagB] = key.split("|||");
      return { tagA, tagB, count };
    });

  // -------------------------------------------------------------------------
  // Full tag cloud
  // -------------------------------------------------------------------------
  const tagFreq = new Map<string, number>();
  for (const tags of allItemTags) {
    for (const tag of tags) {
      const t = tag.toLowerCase();
      tagFreq.set(t, (tagFreq.get(t) ?? 0) + 1);
    }
  }
  const allTags = [...tagFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([tag, count]) => ({ tag, count }));

  // -------------------------------------------------------------------------
  // Dimension insights
  // -------------------------------------------------------------------------
  const dimensionInsights: DimensionInsight[] = scores.map((score) => {
    const sourceTypes: string[] = [];
    let inputCount = 0;

    for (const item of brainstorm) {
      const contributes = item.tags.some((t) =>
        score.contributingTags.includes(t),
      ) || item.dimensions.includes(score.dimension);
      if (contributes) {
        inputCount++;
        if (!sourceTypes.includes("brainstorm")) sourceTypes.push("brainstorm");
      }
    }

    for (const integ of integrations) {
      const contributes = (integ.tags ?? []).some((t) =>
        score.contributingTags.includes(t),
      );
      if (contributes) {
        inputCount++;
        if (!sourceTypes.includes("integration")) sourceTypes.push("integration");
      }
    }

    for (const fw of frameworks) {
      const contributes = fw.tags.some((t) =>
        score.contributingTags.includes(t),
      );
      if (contributes) {
        inputCount++;
        if (!sourceTypes.includes("framework")) sourceTypes.push("framework");
      }
    }

    // Confirmed if ≥2 independent source types
    const confirmed = sourceTypes.length >= 2;

    // Contradiction: check opposing pair logic
    const contradicted = OPPOSING_PAIRS.some(([a, b]) => {
      if (score.dimension !== a && score.dimension !== b) return false;
      const other = score.dimension === a ? b : a;
      const otherScore = scores.find((s) => s.dimension === other);
      return (
        score.level === "strong" &&
        otherScore?.level === "strong" &&
        inputCount > 3
      );
    });

    return {
      dimension: score.dimension,
      inputCount,
      sourceTypes,
      topTags: score.contributingTags.slice(0, 5),
      confirmed,
      contradicted,
    };
  });

  // -------------------------------------------------------------------------
  // Named entity summary (from identity if available)
  // -------------------------------------------------------------------------
  const placeFreq = new Map<string, number>();
  const orgFreq = new Map<string, number>();
  const peopleFreq = new Map<string, number>();

  for (const item of brainstorm) {
    for (const p of item.enrichment?.entities?.places ?? []) {
      placeFreq.set(p, (placeFreq.get(p) ?? 0) + 1);
    }
    for (const o of item.enrichment?.entities?.organizations ?? []) {
      orgFreq.set(o, (orgFreq.get(o) ?? 0) + 1);
    }
    for (const pe of item.enrichment?.entities?.people ?? []) {
      peopleFreq.set(pe, (peopleFreq.get(pe) ?? 0) + 1);
    }
  }
  for (const integ of integrations) {
    for (const p of integ.enrichment?.entities?.places ?? []) {
      placeFreq.set(p, (placeFreq.get(p) ?? 0) + 1);
    }
    for (const o of integ.enrichment?.entities?.organizations ?? []) {
      orgFreq.set(o, (orgFreq.get(o) ?? 0) + 1);
    }
    for (const pe of integ.enrichment?.entities?.people ?? []) {
      peopleFreq.set(pe, (peopleFreq.get(pe) ?? 0) + 1);
    }
  }
  if (inputs.identity?.region) {
    placeFreq.set(inputs.identity.region, (placeFreq.get(inputs.identity.region) ?? 0) + 1);
  }

  const sortedPlaces = [...placeFreq.entries()].sort((a, b) => b[1] - a[1]).map(([p]) => p);
  const sortedOrgs = [...orgFreq.entries()].sort((a, b) => b[1] - a[1]).map(([o]) => o);

  const namedEntitySummary = {
    totalPeople: peopleFreq.size,
    totalOrganizations: orgFreq.size,
    totalPlaces: placeFreq.size,
    topPlaces: sortedPlaces.slice(0, 5),
    topOrganizations: sortedOrgs.slice(0, 5),
  };

  return {
    confidence: Math.round(rawConfidence * 100) / 100,
    confidenceLabel,
    coherence: Math.round(coherenceRaw * 100) / 100,
    coherenceLabel,
    momentum: Math.round(momentum * 100) / 100,
    momentumLabel,
    sourceDiversity: Math.round(sourceDiversity * 100) / 100,
    coverageDensity,
    dimensionInsights,
    tagCoOccurrence,
    allTags,
    namedEntitySummary,
    computedAt: now,
  };
}
