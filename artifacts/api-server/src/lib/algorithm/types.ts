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

export interface AnalysisResult {
  scores: DimensionScore[];
  gaps: Dimension[];
  strengths: Dimension[];
  recommendations: Recommendation[];
  designProfile: DesignProfile;
  summary: string;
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

export interface Integration {
  id: string;
  name: string;
  type: "url" | "rss" | "api" | "database";
  url: string;
  status: "active" | "inactive" | "error";
  lastSynced: string | null;
  tags: string[];
  notes: string | null;
  createdAt: string;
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
