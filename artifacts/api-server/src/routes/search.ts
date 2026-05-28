/**
 * Unified search routes
 *
 * GET  /api/search                    — full-text search across all indexed items
 * GET  /api/search/integration/:id    — live pass-through search into a connected source
 */

import { Router, type IRouter } from "express";
import { readCollection } from "../lib/storage";
import { searchIndex } from "../lib/search";
import { searchIntegration } from "../lib/search/integration-search";
import type { BrainstormItem, Integration } from "../lib/algorithm/types";

const router: IRouter = Router();

// ---------------------------------------------------------------------------
// GET /api/search
// Query params:
//   q          — search query (required)
//   collection — filter by collection (brainstorm | integrations | ...)
//   mode       — "and" (default) | "or"
//   limit      — default 20
//   offset     — default 0
// ---------------------------------------------------------------------------
router.get("/search", (req, res): void => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (!q) {
    res.status(400).json({ error: "q (query) is required" });
    return;
  }

  const collection =
    typeof req.query.collection === "string" ? req.query.collection : undefined;
  const mode =
    req.query.mode === "or" ? "or" : "and";
  const limit = Math.min(
    100,
    parseInt(req.query.limit as string, 10) || 20,
  );
  const offset = parseInt(req.query.offset as string, 10) || 0;

  const { results, total } = searchIndex(q, { collection, mode, limit, offset });

  // Hydrate with full items from their collections
  const hydrated = results.map((r) => {
    try {
      const items = readCollection<Record<string, unknown>>(r.collection);
      const full = items.find((i) => i["id"] === r.id);
      return { ...r, item: full ?? null };
    } catch {
      return { ...r, item: null };
    }
  });

  res.json({
    query: q,
    total,
    limit,
    offset,
    results: hydrated,
  });
});

// ---------------------------------------------------------------------------
// GET /api/search/integration/:id
// Query params:
//   q — search query (required)
// ---------------------------------------------------------------------------
router.get("/search/integration/:id", async (req, res): Promise<void> => {
  const id =
    Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (!q) {
    res.status(400).json({ error: "q (query) is required" });
    return;
  }

  const integrations = readCollection<Integration>("integrations");
  const integration = integrations.find((i) => i.id === id);
  if (!integration) {
    res.status(404).json({ error: "Integration not found" });
    return;
  }

  const response = await searchIntegration(integration, q);
  res.json(response);
});

export default router;
