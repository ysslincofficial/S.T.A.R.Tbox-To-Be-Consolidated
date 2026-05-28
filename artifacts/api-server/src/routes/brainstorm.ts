import { Router, type IRouter } from "express";
import { readCollection, writeCollection, generateId } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import { syncIntegration } from "../lib/sync";
import { extractEntities } from "../lib/sync/entity-extractor";
import { extractTags, extractTopics } from "../lib/sync/tag-extractor";
import { indexItem, removeFromIndex } from "../lib/search";
import type { BrainstormItem, BrainstormEnrichment } from "../lib/algorithm/types";

function buildFullText(item: BrainstormItem): string {
  return [
    item.title,
    item.content ?? "",
    item.notes ?? "",
    item.tags.join(" "),
    item.dimensions.join(" "),
    item.enrichment?.extractedTags?.join(" ") ?? "",
    item.enrichment?.entities?.places?.join(" ") ?? "",
    item.enrichment?.entities?.organizations?.join(" ") ?? "",
    item.enrichment?.entities?.people?.join(" ") ?? "",
  ]
    .filter(Boolean)
    .join(" ");
}

const router: IRouter = Router();

const URL_PATTERN = /https?:\/\/[^\s<>"']+/g;
const HASHTAG_PATTERN = /#([a-zA-Z][a-zA-Z0-9_]{1,30})/g;

/**
 * Enrich a brainstorm item by:
 * - Detecting and fetching URLs found in content or notes
 * - Extracting hashtags from all text fields
 * - Running entity extraction on all text
 * - Merging extracted tags into the item
 */
async function enrichBrainstormItem(
  item: BrainstormItem,
): Promise<BrainstormItem> {
  const combinedText = [item.title, item.content ?? "", item.notes ?? ""].join(" ");

  // Detect URLs — from content/notes if url type, or any embedded URLs
  const detectedUrls = [...new Set(
    [...combinedText.matchAll(URL_PATTERN)].map((m) => m[0].replace(/[.,;:)]+$/, "")),
  )];

  // Extract hashtags as tags
  const hashtagTags = [...combinedText.matchAll(HASHTAG_PATTERN)]
    .map((m) => m[1].toLowerCase());

  // Topics from title + content
  const topics = extractTopics(combinedText);

  // Named entities from all text
  const entities = extractEntities(combinedText.slice(0, 4000));

  let fetchedUrl: string | null = null;
  let urlTags: string[] = [];

  // If this is a url-type item or we found an embedded URL, fetch the first one
  const urlToFetch =
    item.type === "url"
      ? (item.content?.match(URL_PATTERN)?.[0] ?? detectedUrls[0] ?? null)
      : detectedUrls[0] ?? null;

  if (urlToFetch) {
    try {
      const syncResult = await syncIntegration("url", urlToFetch, item.title);
      if (syncResult.success && syncResult.tags.length > 0) {
        urlTags = syncResult.tags;
        fetchedUrl = urlToFetch;
        // Merge entities from URL fetch
        for (const place of syncResult.entities.places) {
          if (!entities.places.includes(place)) entities.places.push(place);
        }
        for (const org of syncResult.entities.organizations) {
          if (!entities.organizations.includes(org)) entities.organizations.push(org);
        }
      }
    } catch {
      // Non-fatal — enrichment is best-effort
    }
  }

  // Plain-text keyword extraction from the content itself
  const contentTags = item.content
    ? extractTags(item.content, 10)
    : [];

  const allExtracted = [
    ...new Set([...hashtagTags, ...topics, ...urlTags, ...contentTags]),
  ].slice(0, 30);

  const enrichment: BrainstormEnrichment = {
    extractedTags: allExtracted,
    entities,
    detectedUrls,
    fetchedUrl,
    enrichedAt: new Date().toISOString(),
  };

  // Merge extracted tags into the item's own tag list (non-destructive)
  const mergedTags = [...new Set([...item.tags, ...allExtracted])].slice(0, 40);

  return { ...item, tags: mergedTags, enrichment };
}

router.get("/brainstorm", async (_req, res): Promise<void> => {
  const items = readCollection<BrainstormItem>("brainstorm");
  res.json(items);
});

router.post("/brainstorm", async (req, res): Promise<void> => {
  const body = req.body as Record<string, unknown>;
  if (!body.title || typeof body.title !== "string") {
    res.status(400).json({ error: "title is required" });
    return;
  }
  const validTypes = ["pdf", "doc", "image", "video", "audio", "text", "url", "note"];
  if (!body.type || !validTypes.includes(body.type as string)) {
    res.status(400).json({ error: `type must be one of: ${validTypes.join(", ")}` });
    return;
  }

  const now = new Date().toISOString();
  const item: BrainstormItem = {
    id: generateId(),
    title: body.title,
    type: body.type as BrainstormItem["type"],
    content: typeof body.content === "string" ? body.content : null,
    filePath: typeof body.filePath === "string" ? body.filePath : null,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : [],
    notes: typeof body.notes === "string" ? body.notes : null,
    dimensions: Array.isArray(body.dimensions) ? (body.dimensions as string[]) : [],
    enrichment: null,
    createdAt: now,
  };

  req.log.info({ id: item.id, type: item.type }, "Brainstorm item created — enriching");

  // Enrich before saving
  const enriched = await enrichBrainstormItem(item);

  const items = readCollection<BrainstormItem>("brainstorm");
  items.push(enriched);
  writeCollection("brainstorm", items);
  indexItem(enriched.id, "brainstorm", enriched.title, buildFullText(enriched), enriched.type, enriched.createdAt);

  req.log.info(
    {
      id: enriched.id,
      tagCount: enriched.tags.length,
      urlFetched: enriched.enrichment?.fetchedUrl !== null,
      entityCount:
        (enriched.enrichment?.entities.people.length ?? 0) +
        (enriched.enrichment?.entities.organizations.length ?? 0) +
        (enriched.enrichment?.entities.places.length ?? 0),
    },
    "Brainstorm item enriched — triggering analysis",
  );

  const analysis = runAnalysis();
  res.status(201).json({ item: enriched, analysis });
});

router.get("/brainstorm/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<BrainstormItem>("brainstorm");
  const item = items.find((i) => i.id === id);
  if (!item) {
    res.status(404).json({ error: "Brainstorm item not found" });
    return;
  }
  res.json(item);
});

router.patch("/brainstorm/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<BrainstormItem>("brainstorm");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Brainstorm item not found" });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const existing = items[idx];
  const validTypes = ["pdf", "doc", "image", "video", "audio", "text", "url", "note"];

  const updated: BrainstormItem = {
    ...existing,
    title: typeof body.title === "string" ? body.title : existing.title,
    type:
      typeof body.type === "string" && validTypes.includes(body.type)
        ? (body.type as BrainstormItem["type"])
        : existing.type,
    content:
      body.content !== undefined
        ? typeof body.content === "string" ? body.content : null
        : existing.content,
    filePath:
      body.filePath !== undefined
        ? typeof body.filePath === "string" ? body.filePath : null
        : existing.filePath,
    tags: Array.isArray(body.tags) ? (body.tags as string[]) : existing.tags,
    notes:
      body.notes !== undefined
        ? typeof body.notes === "string" ? body.notes : null
        : existing.notes,
    dimensions: Array.isArray(body.dimensions)
      ? (body.dimensions as string[])
      : existing.dimensions,
  };

  // Re-enrich if content, notes, or type changed
  const contentChanged =
    updated.content !== existing.content ||
    updated.notes !== existing.notes ||
    updated.type !== existing.type;

  let final = updated;
  if (contentChanged) {
    req.log.info({ id }, "Content changed — re-enriching brainstorm item");
    final = await enrichBrainstormItem(updated);
  }

  items[idx] = final;
  writeCollection("brainstorm", items);
  indexItem(final.id, "brainstorm", final.title, buildFullText(final), final.type, final.createdAt);
  req.log.info({ id }, "Brainstorm item updated — triggering analysis");

  const analysis = runAnalysis();
  res.json({ item: final, analysis });
});

router.delete("/brainstorm/:id", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<BrainstormItem>("brainstorm");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Brainstorm item not found" });
    return;
  }
  items.splice(idx, 1);
  writeCollection("brainstorm", items);
  removeFromIndex(id);
  req.log.info({ id }, "Brainstorm item deleted — triggering analysis");
  runAnalysis();
  res.sendStatus(204);
});

/**
 * POST /api/brainstorm/:id/enrich
 * Manually trigger re-enrichment on an existing item (re-fetches URLs,
 * re-extracts entities and tags from current content).
 */
router.post("/brainstorm/:id/enrich", async (req, res): Promise<void> => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const items = readCollection<BrainstormItem>("brainstorm");
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) {
    res.status(404).json({ error: "Brainstorm item not found" });
    return;
  }

  req.log.info({ id }, "Manual enrichment triggered");
  const enriched = await enrichBrainstormItem(items[idx]);
  items[idx] = enriched;
  writeCollection("brainstorm", items);

  req.log.info(
    {
      id,
      tagCount: enriched.tags.length,
      urlFetched: enriched.enrichment?.fetchedUrl !== null,
    },
    "Re-enrichment complete — triggering analysis",
  );

  const analysis = runAnalysis();
  res.json({ item: enriched, analysis });
});

export default router;
