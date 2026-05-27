import {
  readCollection,
  readSingleton,
  writeCollection,
  writeSingleton,
} from "../storage";
import { scoreDimensions } from "./scorer";
import { generateRecommendations, buildAnalysisSummary } from "./recommender";
import { generateDesignProfile } from "./design";
import { autoPopulateCulturalFrameworks, autoPopulateEcosystem } from "./auto-populate";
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

  // Auto-populate cultural frameworks from identity sector
  if (inputs.identity) {
    autoPopulateCulturalFrameworks(inputs.identity);
    // Reload after potential auto-population
    inputs.frameworks = readCollection<CulturalFramework>("cultural-frameworks");
  }

  const scores = scoreDimensions(inputs);

  // Auto-populate ecosystem resources for gap dimensions
  autoPopulateEcosystem(scores, inputs);
  // Reload ecosystem after potential auto-population
  inputs.ecosystem = readCollection<EcosystemResource>("ecosystem");

  const gaps = scores
    .filter((s) => s.level === "absent" || s.level === "weak")
    .map((s) => s.dimension);

  const strengths = scores
    .filter((s) => s.level === "strong")
    .map((s) => s.dimension);

  // Keep only manual recommendations; algorithmic ones are regenerated fresh each time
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

  const result: AnalysisResult = {
    scores,
    gaps,
    strengths,
    recommendations: allRecommendations,
    designProfile,
    summary,
    analyzedAt,
  };

  writeSingleton<AnalysisResult>("latest-analysis", result);
  writeSingleton("last-analyzed", { analyzedAt });

  return result;
}

export function getLatestAnalysis(): AnalysisResult | null {
  return readSingleton<AnalysisResult>("latest-analysis");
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
