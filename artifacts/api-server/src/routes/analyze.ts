import { Router, type IRouter } from "express";
import { runAnalysis, getLatestAnalysis } from "../lib/algorithm";

const router: IRouter = Router();

router.post("/analyze", async (req, res): Promise<void> => {
  req.log.info("Manual analysis triggered");
  const result = runAnalysis();
  req.log.info(
    {
      gaps: result.gaps,
      strengths: result.strengths,
      recommendationCount: result.recommendations.length,
    },
    "Analysis complete",
  );
  res.json(result);
});

router.get("/analyze/latest", async (req, res): Promise<void> => {
  const result = getLatestAnalysis();
  if (!result) {
    res.status(404).json({
      error: "No analysis run yet — add at least one input and it will run automatically",
    });
    return;
  }
  res.json(result);
});

export default router;
