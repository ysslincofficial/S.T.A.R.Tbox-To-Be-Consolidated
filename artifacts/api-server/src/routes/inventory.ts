/**
 * Inventory routes — storage and retrieval interface
 *
 * GET /api/inventory                          — summary counts
 * GET /api/inventory/items                    — paginated browse across all collections
 * GET /api/inventory/items/:collection/:id    — full item with complete content
 * GET /api/inventory/rounds                   — submission history grouped by week
 */

import { Router, type IRouter } from "express";
import { readCollection, readSingleton, getDataDirStats } from "../lib/storage";
import { listIndexed, listRounds } from "../lib/search";
import type { Identity } from "../lib/algorithm/types";

const router: IRouter = Router();

const BROWSABLE_COLLECTIONS = [
  "brainstorm",
  "integrations",
  "cultural-frameworks",
  "ecosystem",
  "recommendations",
];

// ---------------------------------------------------------------------------
// GET /api/inventory — summary counts (existing behaviour, preserved)
// ---------------------------------------------------------------------------
router.get("/inventory", (_req, res): void => {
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

// ---------------------------------------------------------------------------
// GET /api/inventory/items
// Query params:
//   collection — filter to one collection
//   limit      — default 50
//   offset     — default 0
// ---------------------------------------------------------------------------
router.get("/inventory/items", (req, res): void => {
  const collection =
    typeof req.query.collection === "string" &&
    BROWSABLE_COLLECTIONS.includes(req.query.collection)
      ? req.query.collection
      : undefined;

  const limit = Math.min(100, parseInt(req.query.limit as string, 10) || 50);
  const offset = parseInt(req.query.offset as string, 10) || 0;

  const { items: indexedMeta, total } = listIndexed(collection, limit, offset);

  // Hydrate from actual collections
  const collectionCache: Record<string, Record<string, unknown>[]> = {};
  const hydrated = indexedMeta.map((meta) => {
    if (!collectionCache[meta.collection]) {
      collectionCache[meta.collection] = readCollection<Record<string, unknown>>(
        meta.collection,
      );
    }
    const full = collectionCache[meta.collection].find(
      (i) => i["id"] === meta.id,
    );
    return {
      id: meta.id,
      collection: meta.collection,
      title: meta.title,
      type: meta.type,
      createdAt: meta.createdAt,
      indexedAt: meta.indexedAt,
      termCount: meta.termCount,
      item: full ?? null,
    };
  });

  res.json({
    total,
    limit,
    offset,
    collection: collection ?? "all",
    items: hydrated,
  });
});

// ---------------------------------------------------------------------------
// GET /api/inventory/items/:collection/:id — full item with complete content
// ---------------------------------------------------------------------------
router.get("/inventory/items/:collection/:id", (req, res): void => {
  const col = Array.isArray(req.params.collection)
    ? req.params.collection[0]
    : req.params.collection;
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

  if (!BROWSABLE_COLLECTIONS.includes(col)) {
    res.status(400).json({
      error: `collection must be one of: ${BROWSABLE_COLLECTIONS.join(", ")}`,
    });
    return;
  }

  const items = readCollection<Record<string, unknown>>(col);
  const item = items.find((i) => i["id"] === id);

  if (!item) {
    res.status(404).json({ error: "Item not found" });
    return;
  }

  res.json({ collection: col, item });
});

// ---------------------------------------------------------------------------
// GET /api/inventory/rounds — submission history grouped by ISO week
// ---------------------------------------------------------------------------
router.get("/inventory/rounds", (_req, res): void => {
  const rounds = listRounds();
  res.json({
    total: rounds.length,
    rounds,
  });
});

export default router;
