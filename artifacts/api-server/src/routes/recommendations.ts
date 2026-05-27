import { Router, type IRouter } from "express";
import { readCollection, writeCollection, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import type { Recommendation } from "../lib/algorithm/types";

const router: IRouter = Router();

router.get("/recommendations", async (_req, res): Promise<void> => {
  const items = readCollection<Recommendation>("recommendations");
  res.json(items);
});

router.post("/recommendations", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;
  if (!body.title || typeof body.title !== "string") {
    res.status(400).json({ error: "title is required" });
    return;
  }
  const validCategories = ["business", "community", "cultural", "regional", "creative"];
  if (!body.category || !validCategories.includes(body.category as string)) {
    res.status(400).json({ error: `category must be one of: ${validCategories.join(", ")}` });
    return;
  }
  const validPriorities = ["high", "medium", "low"];
  if (!body.priority || !validPriorities.includes(body.priority as string)) {
    res.status(400).json({ error: `priority must be one of: ${validPriorities.join(", ")}` });
    return;
  }
  if (body.rationale == null || typeof body.rationale !== "string") {
    res.status(400).json({ error: "rationale is required" });
    return;
  }

  const items = readCollection<Recommendation>("recommendations");
  const now = new Date().toISOString();
  const item: Recommendation = {
    id: generateId(),
    title: body.title,
    category: body.category as Recommendation["category"],
    priority: body.priority as Recommendation["priority"],
    rationale: body.rationale,
    actions: Array.isArray(body.actions) ? (body.actions as string[]) : [],
    relatedResources: Array.isArray(body.relatedResources)
      ? (body.relatedResources as string[])
      : [],
    status: "pending",
    score: 0,
    source: "manual",
    notes: typeof body.notes === "string" ? body.notes : null,
    createdAt: now,
  };

  items.push(item);
  writeCollection("recommendations", items);
  req.log.info({ id: item.id }, "Manual recommendation created");
  res.status(201).json(item);
});

router.get("/recommendations/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<Recommendation>("recommendations");
  const item = items.find((i) => i.id === id);
  if (!item) {
    res.status(404).json({ error: "Recommendation not found" });
    return;
  }
  res.json(item);
});

router.patch("/recommendations/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<Recommendation>("recommendations");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Recommendation not found" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const existing = items[idx];
  const validStatuses = ["pending", "in-progress", "completed", "dismissed"];
  const validPriorities = ["high", "medium", "low"];

  const updated: Recommendation = {
    ...existing,
    status:
      typeof body.status === "string" && validStatuses.includes(body.status)
        ? (body.status as Recommendation["status"])
        : existing.status,
    priority:
      typeof body.priority === "string" && validPriorities.includes(body.priority)
        ? (body.priority as Recommendation["priority"])
        : existing.priority,
    notes:
      body.notes !== undefined
        ? typeof body.notes === "string" ? body.notes : null
        : existing.notes,
  };

  items[idx] = updated;
  writeCollection("recommendations", items);
  req.log.info({ id }, "Recommendation updated");
  res.json(updated);
});

router.delete("/recommendations/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<Recommendation>("recommendations");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Recommendation not found" });
    return;
  }
  items.splice(idx, 1);
  writeCollection("recommendations", items);
  req.log.info({ id }, "Recommendation deleted");

  runAnalysis();
  res.sendStatus(204);
});

export default router;
