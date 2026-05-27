import { Router, type IRouter } from "express";
import { readSingleton } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import type { Identity } from "../lib/algorithm/types";

const router: IRouter = Router();

/**
 * Identity is fully auto-built from Brainstorm and Integration inputs.
 * It is never set manually — it reflects the system's understanding of
 * the project based on all submitted content.
 */
router.get("/identity", async (req, res): Promise<void> => {
  let identity = readSingleton<Identity>("identity");

  if (!identity) {
    // Run analysis to build it from whatever inputs exist (even zero)
    const result = runAnalysis();
    identity = result.scores ? readSingleton<Identity>("identity") : null;
  }

  if (!identity) {
    res.status(404).json({
      error: "No identity built yet — add brainstorm items or integrations to generate one",
    });
    return;
  }

  res.json(identity);
});

export default router;
