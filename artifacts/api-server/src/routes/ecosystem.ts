import { Router, type IRouter } from "express";
import { readCollection, writeCollection, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import type { EcosystemResource } from "../lib/algorithm/types";

const router: IRouter = Router();

router.get("/ecosystem", async (_req, res): Promise<void> => {
  const items = readCollection<EcosystemResource>("ecosystem");
  res.json(items);
});

router.post("/ecosystem", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;
  if (!body.name || typeof body.name !== "string") {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const validTypes = [
    "funding", "partner", "venue", "service", "tool", "network", "event", "organization",
  ];
  if (!body.type || !validTypes.includes(body.type as string)) {
    res.status(400).json({ error: `type must be one of: ${validTypes.join(", ")}` });
    return;
  }

  const items = readCollection<EcosystemResource>("ecosystem");
  const now = new Date().toISOString();
  const item: EcosystemResource = {
    id: generateId(),
    name: body.name,
    type: body.type as EcosystemResource["type"],
    description: typeof body.description === "string" ? body.description : null,
    url: typeof body.url === "string" ? body.url : null,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : [],
    sector: Array.isArray(body.sector) ? (body.sector as string[]) : [],
    region: typeof body.region === "string" ? body.region : null,
    relevanceScore: 0,
    createdAt: now,
  };

  items.push(item);
  writeCollection("ecosystem", items);
  req.log.info({ id: item.id }, "Ecosystem resource created — triggering analysis");

  const analysis = runAnalysis();
  res.status(201).json({ resource: item, analysis });
});

router.get("/ecosystem/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<EcosystemResource>("ecosystem");
  const item = items.find((i) => i.id === id);
  if (!item) {
    res.status(404).json({ error: "Ecosystem resource not found" });
    return;
  }
  res.json(item);
});

router.patch("/ecosystem/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<EcosystemResource>("ecosystem");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Ecosystem resource not found" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const existing = items[idx];
  const validTypes = [
    "funding", "partner", "venue", "service", "tool", "network", "event", "organization",
  ];

  const updated: EcosystemResource = {
    ...existing,
    name: typeof body.name === "string" ? body.name : existing.name,
    type:
      typeof body.type === "string" && validTypes.includes(body.type)
        ? (body.type as EcosystemResource["type"])
        : existing.type,
    description:
      body.description !== undefined
        ? typeof body.description === "string" ? body.description : null
        : existing.description,
    url:
      body.url !== undefined
        ? typeof body.url === "string" ? body.url : null
        : existing.url,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : existing.tags,
    sector: Array.isArray(body.sector) ? (body.sector as string[]) : existing.sector,
    region:
      body.region !== undefined
        ? typeof body.region === "string" ? body.region : null
        : existing.region,
  };

  items[idx] = updated;
  writeCollection("ecosystem", items);
  req.log.info({ id }, "Ecosystem resource updated — triggering analysis");

  const analysis = runAnalysis();
  res.json({ resource: updated, analysis });
});

router.delete("/ecosystem/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<EcosystemResource>("ecosystem");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Ecosystem resource not found" });
    return;
  }
  items.splice(idx, 1);
  writeCollection("ecosystem", items);
  req.log.info({ id }, "Ecosystem resource deleted — triggering analysis");

  runAnalysis();
  res.sendStatus(204);
});

export default router;
