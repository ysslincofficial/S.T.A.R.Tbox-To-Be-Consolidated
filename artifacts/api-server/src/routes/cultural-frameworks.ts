import { Router, type IRouter } from "express";
import { readCollection } from "../lib/storage";
import type { CulturalFramework } from "../lib/algorithm/types";

const router: IRouter = Router();

/**
 * Cultural Frameworks are auto-derived from Brainstorm and Integration inputs.
 * They are never created manually — the algorithm generates them based on
 * the inferred sector, dimension scores, and content patterns.
 */
router.get("/cultural-frameworks", async (_req, res): Promise<void> => {
  const items = readCollection<CulturalFramework>("cultural-frameworks");
  res.json(items);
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

export default router;
