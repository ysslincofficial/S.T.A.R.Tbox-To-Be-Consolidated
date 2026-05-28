/**
 * Layer 2 — AI Analysis routes
 *
 * This is DISTINCT from the algorithmic Layer 1 (/api/analyze).
 * Layer 1 runs deterministically (no AI). Layer 2 sends the algorithmic
 * result to Mistral for deep interpretation.
 *
 * POST /api/analyze/ai
 *   Body: { apiKey?: string }
 *   Requires Layer 1 to have run first (POST /api/analyze).
 *   If apiKey is omitted, returns a structured placeholder report.
 *
 * GET /api/analyze/ai/latest
 *   Returns the most recent AI report without re-running.
 */

import { Router, type IRouter } from "express";
import {
  readCollection,
  readSingleton,
  writeCollection,
  writeSingleton,
  generateId,
} from "../lib/storage";
import { getLatestAnalysis } from "../lib/algorithm";
import { runAIAnalysis } from "../lib/algorithm/ai-analyzer";
import type {
  AIAnalysisReport,
  CulturalFramework,
  EcosystemResource,
  Recommendation,
} from "../lib/algorithm/types";

const router: IRouter = Router();

// ---------------------------------------------------------------------------
// POST /api/analyze/ai — trigger the AI layer (Layer 2)
// Body: { apiKey?: string }  — Mistral API key (optional; returns placeholder if omitted)
// ---------------------------------------------------------------------------
router.post("/analyze/ai", async (req, res): Promise<void> => {
  const algorithmicResult = getLatestAnalysis();

  if (!algorithmicResult) {
    res.status(400).json({
      error:
        "No algorithmic analysis found. Run POST /api/analyze first (this happens automatically when you click Submit).",
    });
    return;
  }

  const apiKey = typeof req.body?.apiKey === "string" ? req.body.apiKey : undefined;

  try {
    const report = await runAIAnalysis(algorithmicResult, apiKey);

    // -----------------------------------------------------------------------
    // Feedback loop — write AI actions back into the system
    // These become inputs for the next algorithmic cycle (Layer 1)
    // -----------------------------------------------------------------------
    const now = new Date().toISOString();

    // 1. AI-sourced recommendations
    if (report.actions.recommendations.length > 0) {
      const existing = readCollection<Recommendation>("recommendations");
      const withoutPrevAI = existing.filter((r) => r.source !== ("ai" as any));
      const newRecs: Recommendation[] = report.actions.recommendations.map((r) => ({
        id: generateId(),
        title: r.title,
        category: r.category,
        priority: r.priority,
        rationale: r.rationale,
        actions: r.actions,
        relatedResources: [],
        status: "pending",
        score: r.priority === "high" ? 90 : r.priority === "medium" ? 60 : 30,
        source: "ai" as any,
        notes: `AI report ${report.id} — based on analysis from ${report.basedOnAnalyzedAt}`,
        createdAt: now,
      }));
      writeCollection<Recommendation>("recommendations", [...withoutPrevAI, ...newRecs]);
    }

    // 2. AI-suggested cultural frameworks
    if (report.actions.suggestedFrameworks.length > 0) {
      const existing = readCollection<CulturalFramework>("cultural-frameworks");
      const existingNames = new Set(existing.map((f) => f.name.toLowerCase()));
      const newFrameworks: CulturalFramework[] = report.actions.suggestedFrameworks
        .filter((f) => !existingNames.has(f.name.toLowerCase()))
        .map((f) => ({
          id: generateId(),
          name: f.name,
          type: f.type,
          tags: f.tags,
          description: `[AI-suggested] ${f.description} — ${f.rationale}`,
          weight: 1.0,
          createdAt: now,
        }));
      if (newFrameworks.length > 0) {
        writeCollection<CulturalFramework>("cultural-frameworks", [
          ...existing,
          ...newFrameworks,
        ]);
      }
    }

    // 3. AI-suggested ecosystem resources
    if (report.actions.suggestedResources.length > 0) {
      const existing = readCollection<EcosystemResource>("ecosystem");
      const existingNames = new Set(existing.map((r) => r.name.toLowerCase()));
      const newResources: EcosystemResource[] = report.actions.suggestedResources
        .filter((r) => !existingNames.has(r.name.toLowerCase()))
        .map((r) => ({
          id: generateId(),
          name: r.name,
          type: r.type,
          description: `[AI-suggested] ${r.description} — ${r.rationale}`,
          url: null,
          tags: r.tags,
          sector: [],
          region: null,
          relevanceScore: 80,
          createdAt: now,
        }));
      if (newResources.length > 0) {
        writeCollection<EcosystemResource>("ecosystem", [...existing, ...newResources]);
      }
    }

    // Persist the report
    writeSingleton<AIAnalysisReport>("latest-ai-analysis", report);

    res.json({ ...report, usedApiKey: !!apiKey });
  } catch (err) {
    const message = String(err);
    const isBadKey =
      message.includes("401") || message.includes("403") || message.includes("Unauthorized");
    res.status(isBadKey ? 401 : 500).json({
      error: isBadKey ? "Invalid Mistral API key" : "AI analysis failed",
      detail: message,
    });
  }
});

// ---------------------------------------------------------------------------
// GET /api/analyze/ai/latest — retrieve last AI report
// ---------------------------------------------------------------------------
router.get("/analyze/ai/latest", (req, res): void => {
  const report = readSingleton<AIAnalysisReport>("latest-ai-analysis");
  if (!report) {
    res.status(404).json({
      error: "No AI analysis report yet. Run POST /api/analyze/ai to generate one.",
    });
    return;
  }
  res.json(report);
});

export default router;
