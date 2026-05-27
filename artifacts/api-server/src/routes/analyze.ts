import { Router, type IRouter } from "express";
import { runAnalysis } from "../lib/algorithm";

const router: IRouter = Router();

router.post("/analyze", async (req, res): Promise<void> => {
  req.log.info("Starting algorithmic analysis");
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

export default router;
