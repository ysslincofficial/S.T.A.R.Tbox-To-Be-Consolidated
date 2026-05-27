import { Router, type IRouter } from "express";
import { readCollection, readSingleton, getDataDirStats } from "../lib/storage";
import type { Identity } from "../lib/algorithm/types";

const router: IRouter = Router();

router.get("/inventory", async (_req, res): Promise<void> => {
  const identity = readSingleton<Identity>("identity");
  const frameworks = readCollection("cultural-frameworks");
  const integrations = readCollection("integrations");
  const brainstorm = readCollection("brainstorm");
  const ecosystem = readCollection("ecosystem");
  const recommendations = readCollection("recommendations");
  const designProfile = readSingleton("design");
  const lastAnalyzedRaw = readSingleton<{ analyzedAt: string }>("last-analyzed");

  const stats = getDataDirStats();
  const totalItems =
    (identity ? 1 : 0) +
    frameworks.length +
    integrations.length +
    brainstorm.length +
    ecosystem.length +
    recommendations.length;

  res.json({
    hasIdentity: identity !== null,
    culturalFrameworkCount: frameworks.length,
    integrationCount: integrations.length,
    brainstormCount: brainstorm.length,
    ecosystemCount: ecosystem.length,
    recommendationCount: recommendations.length,
    lastAnalyzed: lastAnalyzedRaw?.analyzedAt ?? null,
    totalItems,
    designProfileExists: designProfile !== null,
    storageFiles: stats.files,
    storageSizeBytes: stats.totalBytes,
  });
});

export default router;
