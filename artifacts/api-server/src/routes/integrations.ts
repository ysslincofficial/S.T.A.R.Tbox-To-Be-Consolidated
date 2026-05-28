import { Router, type IRouter } from "express";
import { readCollection, writeCollection, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import { syncIntegration } from "../lib/sync";
import { indexItem, removeFromIndex } from "../lib/search";
import type { Integration, IntegrationEnrichment } from "../lib/algorithm/types";

function buildIntegrationFullText(item: Integration): string {
  return [
    item.name,
    item.url,
    item.notes ?? "",
    (item.tags ?? []).join(" "),
    item.enrichment?.categories?.join(" ") ?? "",
    item.enrichment?.entities?.places?.join(" ") ?? "",
    item.enrichment?.entities?.organizations?.join(" ") ?? "",
    item.enrichment?.entities?.people?.join(" ") ?? "",
    item.enrichment?.specialty ?? "",
  ]
    .filter(Boolean)
    .join(" ");
}

const router: IRouter = Router();

const VALID_TYPES = [
  "url", "rss", "api", "database",
  "youtube", "github", "podcast", "academic",
];

function buildEnrichment(syncResult: {
  freshnessScore: number;
  authorityScore: number;
  specialty: string;
  entities: IntegrationEnrichment["entities"];
  categories: string[];
  author: string | null;
  publishedAt: string | null;
}): IntegrationEnrichment {
  return {
    freshnessScore: syncResult.freshnessScore,
    authorityScore: syncResult.authorityScore,
    specialty: syncResult.specialty,
    entities: syncResult.entities,
    categories: syncResult.categories,
    author: syncResult.author,
    publishedAt: syncResult.publishedAt,
  };
}

router.get("/integrations", async (_req, res): Promise<void> => {
  const items = readCollection<Integration>("integrations");
  res.json(items);
});

router.post("/integrations", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;
  if (!body.name || typeof body.name !== "string") {
    res.status(400).json({ error: "name is required" });
    return;
  }
  if (!body.type || !VALID_TYPES.includes(body.type as string)) {
    res.status(400).json({ error: `type must be one of: ${VALID_TYPES.join(", ")}` });
    return;
  }
  if (!body.url || typeof body.url !== "string") {
    res.status(400).json({ error: "url is required" });
    return;
  }

  const now = new Date().toISOString();
  const item: Integration = {
    id: generateId(),
    name: body.name,
    type: body.type as Integration["type"],
    url: body.url,
    status: "active",
    lastSynced: null,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : [],
    notes: typeof body.notes === "string" ? body.notes : null,
    enrichment: null,
    createdAt: now,
  };

  // Save immediately so it exists even if sync fails
  const items = readCollection<Integration>("integrations");
  items.push(item);
  writeCollection("integrations", items);

  req.log.info({ id: item.id, type: item.type }, "Integration created — auto-syncing");

  const syncResult = await syncIntegration(item.type, item.url, item.name);

  // Update with sync results
  const current = readCollection<Integration>("integrations");
  const idx = current.findIndex((i) => i.id === item.id);
  if (idx >= 0) {
    if (syncResult.success && syncResult.tags.length > 0) {
      const merged = [...new Set([...item.tags, ...syncResult.tags])];
      current[idx] = {
        ...current[idx],
        tags: merged,
        status: "active",
        lastSynced: syncResult.syncedAt,
        notes: syncResult.description ?? item.notes,
        enrichment: buildEnrichment(syncResult),
      };
      item.tags = merged;
    } else if (!syncResult.success) {
      current[idx] = {
        ...current[idx],
        lastSynced: syncResult.syncedAt,
        notes: `Sync error: ${syncResult.error ?? "unknown"} — will retry on next sync`,
        enrichment: buildEnrichment(syncResult),
      };
    } else {
      // Success but no tags — store enrichment metadata anyway
      current[idx] = {
        ...current[idx],
        lastSynced: syncResult.syncedAt,
        enrichment: buildEnrichment(syncResult),
      };
    }
    writeCollection("integrations", current);
    Object.assign(item, current[idx]);
  }

  indexItem(item.id, "integrations", item.name, buildIntegrationFullText(item), item.type, item.createdAt);

  req.log.info(
    {
      id: item.id,
      tagCount: syncResult.tags.length,
      authorityScore: syncResult.authorityScore,
      freshnessScore: syncResult.freshnessScore,
      specialty: syncResult.specialty,
      success: syncResult.success,
    },
    "Integration sync complete — triggering analysis",
  );

  const analysis = runAnalysis();
  res.status(201).json({ integration: item, syncResult, analysis });
});

router.get("/integrations/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<Integration>("integrations");
  const item = items.find((i) => i.id === id);
  if (!item) {
    res.status(404).json({ error: "Integration not found" });
    return;
  }
  res.json(item);
});

router.patch("/integrations/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<Integration>("integrations");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Integration not found" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const existing = items[idx];
  const validStatuses = ["active", "inactive", "error"];

  const updated: Integration = {
    ...existing,
    name: typeof body.name === "string" ? body.name : existing.name,
    type:
      typeof body.type === "string" && VALID_TYPES.includes(body.type)
        ? (body.type as Integration["type"])
        : existing.type,
    url: typeof body.url === "string" ? body.url : existing.url,
    status:
      typeof body.status === "string" && validStatuses.includes(body.status)
        ? (body.status as Integration["status"])
        : existing.status,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : existing.tags,
    notes:
      body.notes !== undefined
        ? typeof body.notes === "string" ? body.notes : null
        : existing.notes,
  };

  items[idx] = updated;
  writeCollection("integrations", items);
  indexItem(updated.id, "integrations", updated.name, buildIntegrationFullText(updated), updated.type, updated.createdAt);
  req.log.info({ id }, "Integration updated — triggering analysis");

  const analysis = runAnalysis();
  res.json({ integration: updated, analysis });
});

router.delete("/integrations/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<Integration>("integrations");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Integration not found" });
    return;
  }
  items.splice(idx, 1);
  writeCollection("integrations", items);
  removeFromIndex(id);
  req.log.info({ id }, "Integration deleted — triggering analysis");
  runAnalysis();
  res.sendStatus(204);
});

/**
 * POST /api/integrations/:id/sync
 * Re-fetch the source, extract fresh tags and enrichment data.
 * Existing tags are always preserved if the new sync fails.
 */
router.post("/integrations/:id/sync", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<Integration>("integrations");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Integration not found" });
    return;
  }

  const item = items[idx];
  req.log.info({ id, url: item.url }, "Manual re-sync triggered");

  const syncResult = await syncIntegration(item.type, item.url, item.name);

  if (syncResult.success && syncResult.tags.length > 0) {
    const merged = [...new Set([...item.tags, ...syncResult.tags])].slice(0, 40);
    items[idx] = {
      ...item,
      tags: merged,
      status: "active",
      lastSynced: syncResult.syncedAt,
      notes: syncResult.description ?? item.notes,
      enrichment: buildEnrichment(syncResult),
    };
  } else {
    // Preserve everything — just record the attempt and update enrichment metadata
    items[idx] = {
      ...item,
      lastSynced: syncResult.syncedAt,
      notes: syncResult.success
        ? item.notes
        : `Last sync error (${syncResult.syncedAt}): ${syncResult.error ?? "unknown"} — existing tags preserved`,
      enrichment: syncResult.authorityScore > 0
        ? buildEnrichment(syncResult)
        : item.enrichment,
    };
  }

  writeCollection("integrations", items);
  indexItem(items[idx].id, "integrations", items[idx].name, buildIntegrationFullText(items[idx]), items[idx].type, items[idx].createdAt);

  req.log.info(
    {
      id,
      tagCount: syncResult.tags.length,
      authorityScore: syncResult.authorityScore,
      freshnessScore: syncResult.freshnessScore,
      success: syncResult.success,
    },
    "Re-sync complete — triggering analysis",
  );

  const analysis = runAnalysis();
  res.json({ integration: items[idx], syncResult, analysis });
});

export default router;
