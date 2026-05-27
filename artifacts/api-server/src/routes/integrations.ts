import { Router, type IRouter } from "express";
import { readCollection, writeCollection, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import { syncIntegration } from "../lib/sync";
import type { Integration } from "../lib/algorithm/types";

const router: IRouter = Router();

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
  const validTypes = ["url", "rss", "api", "database"];
  if (!body.type || !validTypes.includes(body.type as string)) {
    res.status(400).json({ error: `type must be one of: ${validTypes.join(", ")}` });
    return;
  }
  if (!body.url || typeof body.url !== "string") {
    res.status(400).json({ error: "url is required" });
    return;
  }

  const items = readCollection<Integration>("integrations");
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
    createdAt: now,
  };

  items.push(item);
  writeCollection("integrations", items);
  req.log.info({ id: item.id }, "Integration created — auto-syncing");

  // Auto-sync immediately after save
  const syncResult = await syncIntegration(item.type, item.url, item.name);

  // Merge extracted tags and update status
  const current = readCollection<Integration>("integrations");
  const idx = current.findIndex((i) => i.id === item.id);
  if (idx >= 0) {
    const merged = [...new Set([...item.tags, ...syncResult.tags])];
    current[idx] = {
      ...current[idx],
      tags: merged,
      status: syncResult.success ? "active" : "error",
      lastSynced: syncResult.syncedAt,
      notes: syncResult.success
        ? (syncResult.description ?? item.notes)
        : `Sync failed: ${syncResult.error}`,
    };
    writeCollection("integrations", current);
    item.tags = merged;
    item.status = current[idx].status;
    item.lastSynced = syncResult.syncedAt;
  }

  req.log.info(
    { id: item.id, tagCount: syncResult.tags.length, success: syncResult.success },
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
    type: typeof body.type === "string" ? (body.type as Integration["type"]) : existing.type,
    url: typeof body.url === "string" ? body.url : existing.url,
    status:
      typeof body.status === "string" && validStatuses.includes(body.status)
        ? (body.status as Integration["status"])
        : existing.status,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : existing.tags,
    notes:
      body.notes !== undefined
        ? typeof body.notes === "string"
          ? body.notes
          : null
        : existing.notes,
  };

  items[idx] = updated;
  writeCollection("integrations", items);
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
  req.log.info({ id }, "Integration deleted — triggering analysis");
  runAnalysis();
  res.sendStatus(204);
});

/**
 * Manual re-sync — re-fetches the URL, extracts fresh tags, merges them
 * into the integration, and re-runs analysis.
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
    // Merge new tags with existing ones — preserve any tags that pre-exist
    const merged = [...new Set([...item.tags, ...syncResult.tags])].slice(0, 40);
    items[idx] = {
      ...item,
      tags: merged,
      status: "active",
      lastSynced: syncResult.syncedAt,
      notes: syncResult.description ?? item.notes,
    };
  } else {
    // Sync failed or returned no tags — preserve everything, just record the attempt
    items[idx] = {
      ...item,
      lastSynced: syncResult.syncedAt,
      notes: syncResult.success
        ? item.notes
        : `Last sync error: ${syncResult.error ?? "unknown"} (existing tags preserved)`,
    };
  }

  writeCollection("integrations", items);

  req.log.info(
    { id, tagCount: syncResult.tags.length, success: syncResult.success },
    "Re-sync complete — triggering analysis",
  );

  const analysis = runAnalysis();
  res.json({ integration: items[idx], syncResult, analysis });
});

export default router;
