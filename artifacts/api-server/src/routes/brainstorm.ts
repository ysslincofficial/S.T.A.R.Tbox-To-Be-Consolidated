import { Router, type IRouter } from "express";
import { readCollection, writeCollection, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import type { BrainstormItem } from "../lib/algorithm/types";

const router: IRouter = Router();

router.get("/brainstorm", async (_req, res): Promise<void> => {
  const items = readCollection<BrainstormItem>("brainstorm");
  res.json(items);
});

router.post("/brainstorm", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;
  if (!body.title || typeof body.title !== "string") {
    res.status(400).json({ error: "title is required" });
    return;
  }
  const validTypes = ["pdf", "doc", "image", "video", "audio", "text", "url", "note"];
  if (!body.type || !validTypes.includes(body.type as string)) {
    res.status(400).json({ error: `type must be one of: ${validTypes.join(", ")}` });
    return;
  }

  const items = readCollection<BrainstormItem>("brainstorm");
  const now = new Date().toISOString();
  const item: BrainstormItem = {
    id: generateId(),
    title: body.title,
    type: body.type as BrainstormItem["type"],
    content: typeof body.content === "string" ? body.content : null,
    filePath: typeof body.filePath === "string" ? body.filePath : null,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : [],
    notes: typeof body.notes === "string" ? body.notes : null,
    dimensions: Array.isArray(body.dimensions) ? (body.dimensions as string[]) : [],
    createdAt: now,
  };

  items.push(item);
  writeCollection("brainstorm", items);
  req.log.info({ id: item.id }, "Brainstorm item created — triggering analysis");

  const analysis = runAnalysis();
  res.status(201).json({ item, analysis });
});

router.get("/brainstorm/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<BrainstormItem>("brainstorm");
  const item = items.find((i) => i.id === id);
  if (!item) {
    res.status(404).json({ error: "Brainstorm item not found" });
    return;
  }
  res.json(item);
});

router.patch("/brainstorm/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<BrainstormItem>("brainstorm");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Brainstorm item not found" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const existing = items[idx];
  const validTypes = ["pdf", "doc", "image", "video", "audio", "text", "url", "note"];

  const updated: BrainstormItem = {
    ...existing,
    title: typeof body.title === "string" ? body.title : existing.title,
    type:
      typeof body.type === "string" && validTypes.includes(body.type)
        ? (body.type as BrainstormItem["type"])
        : existing.type,
    content:
      body.content !== undefined
        ? typeof body.content === "string" ? body.content : null
        : existing.content,
    filePath:
      body.filePath !== undefined
        ? typeof body.filePath === "string" ? body.filePath : null
        : existing.filePath,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : existing.tags,
    notes:
      body.notes !== undefined
        ? typeof body.notes === "string" ? body.notes : null
        : existing.notes,
    dimensions: Array.isArray(body.dimensions)
      ? (body.dimensions as string[])
      : existing.dimensions,
  };

  items[idx] = updated;
  writeCollection("brainstorm", items);
  req.log.info({ id }, "Brainstorm item updated — triggering analysis");

  const analysis = runAnalysis();
  res.json({ item: updated, analysis });
});

router.delete("/brainstorm/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<BrainstormItem>("brainstorm");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Brainstorm item not found" });
    return;
  }
  items.splice(idx, 1);
  writeCollection("brainstorm", items);
  req.log.info({ id }, "Brainstorm item deleted — triggering analysis");

  runAnalysis();
  res.sendStatus(204);
});

export default router;
