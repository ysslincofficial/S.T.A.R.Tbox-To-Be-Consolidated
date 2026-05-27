import { Router, type IRouter } from "express";
import { readCollection, writeCollection, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import type { CulturalFramework } from "../lib/algorithm/types";

const router: IRouter = Router();

router.get("/cultural-frameworks", async (_req, res): Promise<void> => {
  const items = readCollection<CulturalFramework>("cultural-frameworks");
  res.json(items);
});

router.post("/cultural-frameworks", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;
  if (!body.name || typeof body.name !== "string") {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const validTypes = ["regional", "industry", "community", "creative", "mindset", "global"];
  if (!body.type || !validTypes.includes(body.type as string)) {
    res.status(400).json({ error: `type must be one of: ${validTypes.join(", ")}` });
    return;
  }

  const items = readCollection<CulturalFramework>("cultural-frameworks");
  const now = new Date().toISOString();
  const item: CulturalFramework = {
    id: generateId(),
    name: body.name,
    type: body.type as CulturalFramework["type"],
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : [],
    description: typeof body.description === "string" ? body.description : null,
    weight: typeof body.weight === "number" ? body.weight : 1.0,
    createdAt: now,
  };

  items.push(item);
  writeCollection("cultural-frameworks", items);
  req.log.info({ id: item.id }, "Cultural framework created — triggering analysis");

  const analysis = runAnalysis();
  res.status(201).json({ framework: item, analysis });
});

router.get("/cultural-frameworks/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<CulturalFramework>("cultural-frameworks");
  const item = items.find((i) => i.id === id);
  if (!item) {
    res.status(404).json({ error: "Cultural framework not found" });
    return;
  }
  res.json(item);
});

router.patch("/cultural-frameworks/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<CulturalFramework>("cultural-frameworks");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Cultural framework not found" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const existing = items[idx];
  const updated: CulturalFramework = {
    ...existing,
    name: typeof body.name === "string" ? body.name : existing.name,
    type: typeof body.type === "string" ? (body.type as CulturalFramework["type"]) : existing.type,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : existing.tags,
    description:
      body.description !== undefined
        ? typeof body.description === "string" ? body.description : null
        : existing.description,
    weight: typeof body.weight === "number" ? body.weight : existing.weight,
  };

  items[idx] = updated;
  writeCollection("cultural-frameworks", items);
  req.log.info({ id }, "Cultural framework updated — triggering analysis");

  const analysis = runAnalysis();
  res.json({ framework: updated, analysis });
});

router.delete("/cultural-frameworks/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<CulturalFramework>("cultural-frameworks");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Cultural framework not found" });
    return;
  }
  items.splice(idx, 1);
  writeCollection("cultural-frameworks", items);
  req.log.info({ id }, "Cultural framework deleted — triggering analysis");

  runAnalysis();
  res.sendStatus(204);
});

export default router;
