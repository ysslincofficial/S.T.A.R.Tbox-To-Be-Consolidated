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
import { buildIdentityFromContent } from "./identity-builder";
import { computeInsights } from "./insights";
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
  const brainstorm = readCollection<BrainstormItem>("brainstorm");
  const integrations = readCollection<Integration>("integrations");

  // Step 1: Auto-build identity entirely from brainstorm + integration inputs.
  // Identity is never manually set — it is always derived from what the user
  // puts into the system. Preserve the stable id and createdAt across runs.
  const existingIdentity = readSingleton<Identity>("identity");
  const identity = buildIdentityFromContent(
    brainstorm,
    integrations,
    existingIdentity?.id,
    existingIdentity?.createdAt,
  );
  writeSingleton("identity", identity);

  // Step 2: Auto-derive cultural frameworks from identity + content
  autoPopulateCulturalFrameworks(identity);
  const frameworks = readCollection<CulturalFramework>("cultural-frameworks");

  // Step 3: Score all 5 dimensions
  const inputs: AlgorithmInputs = {
    identity,
    frameworks,
    integrations,
    brainstorm,
    ecosystem: readCollection<EcosystemResource>("ecosystem"),
  };
  const scores = scoreDimensions(inputs);

  // Step 4: Auto-populate ecosystem resources for gap dimensions
  autoPopulateEcosystem(scores, inputs);
  inputs.ecosystem = readCollection<EcosystemResource>("ecosystem");

  const gaps = scores
    .filter((s) => s.level === "absent" || s.level === "weak" || s.level === "moderate")
    .map((s) => s.dimension);

  const strengths = scores
    .filter((s) => s.level === "strong")
    .map((s) => s.dimension);

  // Step 5: Generate recommendations — keep only manual ones, regenerate algorithmic
  const existingRecs = readCollection<Recommendation>("recommendations").filter(
    (r) => r.source === "manual",
  );
  const algorithmicRecs = generateRecommendations(scores, inputs);
  const allRecommendations = [...existingRecs, ...algorithmicRecs];
  writeCollection<Recommendation>("recommendations", allRecommendations);

  // Step 6: Generate design profile
  const designProfile = generateDesignProfile(scores, inputs);
  writeSingleton<DesignProfile>("design", designProfile);

  // Step 7: Compute insights layer
  const insights = computeInsights(inputs, scores);

  // Step 8: Build summary and persist result
  const summary = buildAnalysisSummary(scores, inputs);
  const analyzedAt = new Date().toISOString();

  const result: AnalysisResult = {
    scores,
    gaps,
    strengths,
    recommendations: allRecommendations,
    designProfile,
    summary,
    insights,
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
