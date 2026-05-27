import { Router, type IRouter } from "express";
import { readSingleton } from "../lib/storage";
import type { DesignProfile } from "../lib/algorithm/types";

const router: IRouter = Router();

router.get("/design", async (_req, res): Promise<void> => {
  const profile = readSingleton<DesignProfile>("design");
  if (!profile) {
    res.status(404).json({ error: "Design profile not generated yet — run /api/analyze first" });
    return;
  }
  res.json(profile);
});

export default router;
