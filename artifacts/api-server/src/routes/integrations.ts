import { Router, type IRouter } from "express";
import { readCollection, writeCollection, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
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
  req.log.info({ id: item.id }, "Integration created — triggering analysis");

  const analysis = runAnalysis();
  res.status(201).json({ integration: item, analysis });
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
        ? typeof body.notes === "string" ? body.notes : null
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

export default router;
