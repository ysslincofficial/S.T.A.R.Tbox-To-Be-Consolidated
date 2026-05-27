import { Router, type IRouter } from "express";
import { readCollection } from "../lib/storage";
import type { EcosystemResource } from "../lib/algorithm/types";

const router: IRouter = Router();

/**
 * Ecosystem resources are auto-suggested based on dimension gaps identified
 * in the analysis. They are never created manually — the algorithm populates
 * this section in response to Brainstorm and Integration inputs.
 */
router.get("/ecosystem", async (_req, res): Promise<void> => {
  const items = readCollection<EcosystemResource>("ecosystem");
  res.json(items);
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

export default router;
