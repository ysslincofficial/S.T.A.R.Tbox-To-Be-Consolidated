import { readCollection, readSingleton, writeCollection, writeSingleton } from "../storage";
import { scoreDimensions } from "./scorer";
import { generateRecommendations, buildAnalysisSummary } from "./recommender";
import { generateDesignProfile } from "./design";
import type {
  AlgorithmInputs,
  AnalysisResult,
  BrainstormItem,
  CulturalFramework,
  DesignProfile,
  EcosystemResource,
  Identity,
  Integration,
  Recommendation,
} from "./types";

export function loadInputs(): AlgorithmInputs {
  return {
    identity: readSingleton<Identity>("identity"),
    frameworks: readCollection<CulturalFramework>("cultural-frameworks"),
    integrations: readCollection<Integration>("integrations"),
    brainstorm: readCollection<BrainstormItem>("brainstorm"),
    ecosystem: readCollection<EcosystemResource>("ecosystem"),
  };
}

export function runAnalysis(): AnalysisResult {
  const inputs = loadInputs();
  const scores = scoreDimensions(inputs);

  const gaps = scores
    .filter((s) => s.level === "absent" || s.level === "weak")
    .map((s) => s.dimension);

  const strengths = scores
    .filter((s) => s.level === "strong")
    .map((s) => s.dimension);

  const existingRecs = readCollection<Recommendation>("recommendations").filter(
    (r) => r.source === "manual",
  );

  const algorithmicRecs = generateRecommendations(scores, inputs);
  const allRecommendations = [...existingRecs, ...algorithmicRecs];

  writeCollection<Recommendation>("recommendations", allRecommendations);

  const designProfile = generateDesignProfile(scores, inputs);
  writeSingleton<DesignProfile>("design", designProfile);

  const summary = buildAnalysisSummary(scores, inputs);
  const analyzedAt = new Date().toISOString();

  writeSingleton("last-analyzed", { analyzedAt });

  return {
    scores,
    gaps,
    strengths,
    recommendations: allRecommendations,
    designProfile,
    summary,
    analyzedAt,
  };
}

export type {
  AlgorithmInputs,
  AnalysisResult,
  BrainstormItem,
  CulturalFramework,
  DesignProfile,
  EcosystemResource,
  Identity,
  Integration,
  Recommendation,
};
