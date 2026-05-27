import type { ExtractedEntities } from "../sync/entity-extractor";

export type Dimension = "business" | "community" | "cultural" | "regional" | "creative";

export const ALL_DIMENSIONS: Dimension[] = [
  "business",
  "community",
  "cultural",
  "regional",
  "creative",
];

export type DimensionLevel = "strong" | "moderate" | "weak" | "absent";

export interface DimensionScore {
  dimension: Dimension;
  score: number;
  normalizedScore: number;
  contributingTags: string[];
  level: DimensionLevel;
  confirmedByMultipleSources: boolean;
}

export interface DesignFont {
  name: string;
  category: "serif" | "sans-serif" | "display" | "monospace" | "handwritten";
  rationale: string;
}

export interface DesignColor {
  hex: string;
  name: string;
  role: "primary" | "secondary" | "accent" | "neutral" | "background";
}

export interface DesignProfile {
  fonts: DesignFont[];
  colorPalette: DesignColor[];
  layoutStyle: string;
  aestheticTags: string[];
  inspirationSources: string[];
  rationale: string | null;
  updatedAt: string;
}

export interface Recommendation {
  id: string;
  title: string;
  category: Dimension;
  priority: "high" | "medium" | "low";
  rationale: string;
  actions: string[];
  relatedResources: string[];
  status: "pending" | "in-progress" | "completed" | "dismissed";
  score: number;
  source: "algorithmic" | "manual";
  notes: string | null;
  createdAt: string;
}

export interface AnalysisInsights {
  confidence: number;
  confidenceLabel: "high" | "medium" | "low" | "insufficient";
  coherence: number;
  coherenceLabel: "strong" | "moderate" | "mixed" | "fragmented";
  momentum: number;
  momentumLabel: "active" | "steady" | "stale";
  sourceDiversity: number;
  coverageDensity: Partial<Record<Dimension, number>>;
  dimensionInsights: {
    dimension: Dimension;
    inputCount: number;
    sourceTypes: string[];
    topTags: string[];
    confirmed: boolean;
    contradicted: boolean;
  }[];
  tagCoOccurrence: { tagA: string; tagB: string; count: number }[];
  allTags: { tag: string; count: number }[];
  namedEntitySummary: {
    totalPeople: number;
    totalOrganizations: number;
    totalPlaces: number;
    topPlaces: string[];
    topOrganizations: string[];
  };
  computedAt: string;
}

export interface AnalysisResult {
  scores: DimensionScore[];
  gaps: Dimension[];
  strengths: Dimension[];
  recommendations: Recommendation[];
  designProfile: DesignProfile;
  summary: string;
  insights: AnalysisInsights;
  analyzedAt: string;
}

export interface Identity {
  id: string;
  name: string;
  role: string | null;
  sector: string | null;
  region: string | null;
  goals: string[];
  strengths: string[];
  interests: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CulturalFramework {
  id: string;
  name: string;
  type: "regional" | "industry" | "community" | "creative" | "mindset" | "global";
  tags: string[];
  description: string | null;
  weight: number;
  createdAt: string;
}

export interface IntegrationEnrichment {
  freshnessScore: number;
  authorityScore: number;
  specialty: string;
  entities: ExtractedEntities;
  categories: string[];
  author: string | null;
  publishedAt: string | null;
}

export interface Integration {
  id: string;
  name: string;
  type: "url" | "rss" | "api" | "database" | "youtube" | "github" | "podcast" | "academic";
  url: string;
  status: "active" | "inactive" | "error";
  lastSynced: string | null;
  tags: string[];
  notes: string | null;
  enrichment: IntegrationEnrichment | null;
  createdAt: string;
}

export interface BrainstormEnrichment {
  extractedTags: string[];
  entities: ExtractedEntities;
  detectedUrls: string[];
  fetchedUrl: string | null;
  enrichedAt: string;
}

export interface BrainstormItem {
  id: string;
  title: string;
  type: "pdf" | "doc" | "image" | "video" | "audio" | "text" | "url" | "note";
  content: string | null;
  filePath: string | null;
  tags: string[];
  notes: string | null;
  dimensions: string[];
  enrichment: BrainstormEnrichment | null;
  createdAt: string;
}

export interface EcosystemResource {
  id: string;
  name: string;
  type:
    | "funding"
    | "partner"
    | "venue"
    | "service"
    | "tool"
    | "network"
    | "event"
    | "organization";
  description: string | null;
  url: string | null;
  tags: string[];
  sector: string[];
  region: string | null;
  relevanceScore: number;
  createdAt: string;
}

export interface AlgorithmInputs {
  identity: Identity | null;
  frameworks: CulturalFramework[];
  integrations: Integration[];
  brainstorm: BrainstormItem[];
  ecosystem: EcosystemResource[];
}
