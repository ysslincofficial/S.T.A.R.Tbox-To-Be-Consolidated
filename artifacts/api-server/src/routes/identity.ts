import { Router, type IRouter } from "express";
import { readSingleton, writeSingleton, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import type { Identity } from "../lib/algorithm/types";

const router: IRouter = Router();

router.get("/identity", async (req, res): Promise<void> => {
  const identity = readSingleton<Identity>("identity");
  if (!identity) {
    res.status(404).json({ error: "Identity not set yet" });
    return;
  }
  res.json(identity);
});

router.put("/identity", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;
  if (!body.name || typeof body.name !== "string") {
    res.status(400).json({ error: "name is required" });
    return;
  }

  const existing = readSingleton<Identity>("identity");
  const now = new Date().toISOString();

  const identity: Identity = {
    id: existing?.id ?? generateId(),
    name: body.name,
    role: typeof body.role === "string" ? body.role : null,
    sector: typeof body.sector === "string" ? body.sector : null,
    region: typeof body.region === "string" ? body.region : null,
    goals: Array.isArray(body.goals) ? (body.goals as string[]) : [],
    strengths: Array.isArray(body.strengths) ? (body.strengths as string[]) : [],
    interests: Array.isArray(body.interests) ? (body.interests as string[]) : [],
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  writeSingleton("identity", identity);
  req.log.info({ id: identity.id }, "Identity upserted — triggering analysis");

  const analysis = runAnalysis();
  res.json({ identity, analysis });
});

export default router;
