import { Router, type IRouter } from "express";
import { readCollection, writeCollection } from "../lib/storage";
import type { Recommendation } from "../lib/algorithm/types";

const router: IRouter = Router();

/**
 * Recommendations are fully algorithmic — generated automatically from
 * dimension gap analysis. The only allowed user action is updating the
 * status of a recommendation (pending → in-progress → completed / dismissed).
 */
router.get("/recommendations", async (_req, res): Promise<void> => {
  const items = readCollection<Recommendation>("recommendations");
  res.json(items);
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

/**
 * PATCH allows updating status and notes only — content is always algorithmic.
 */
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
        ? typeof body.notes === "string"
          ? body.notes
          : null
        : existing.notes,
  };

  items[idx] = updated;
  writeCollection("recommendations", items);
  req.log.info({ id, status: updated.status }, "Recommendation status updated");
  res.json(updated);
});

export default router;
