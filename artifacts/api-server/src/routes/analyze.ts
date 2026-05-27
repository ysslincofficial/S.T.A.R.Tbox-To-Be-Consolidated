import { Router, type IRouter } from "express";
import { runAnalysis, getLatestAnalysis, loadInputs } from "../lib/algorithm";
import { computeInsights } from "../lib/algorithm/insights";
import { scoreDimensions } from "../lib/algorithm/scorer";

const router: IRouter = Router();

router.post("/analyze", async (req, res): Promise<void> => {
  req.log.info("Manual analysis triggered");
  const result = runAnalysis();
  req.log.info(
    {
      gaps: result.gaps,
      strengths: result.strengths,
      recommendationCount: result.recommendations.length,
      confidenceLabel: result.insights.confidenceLabel,
    },
    "Analysis complete",
  );
  res.json(result);
});

router.get("/analyze/latest", async (_req, res): Promise<void> => {
  const result = getLatestAnalysis();
  if (!result) {
    res.status(404).json({
      error: "No analysis run yet — add at least one input and it will run automatically",
    });
    return;
  }
  res.json(result);
});

/**
 * GET /api/analyze/insights
 * Deep meta-analysis layer without re-running the full analysis.
 * Returns confidence, coherence, momentum, source diversity, tag co-occurrence,
 * dimension insights, and named entity summary.
 */
router.get("/analyze/insights", async (_req, res): Promise<void> => {
  const cached = getLatestAnalysis();
  if (cached?.insights) {
    res.json(cached.insights);
    return;
  }

  // Compute fresh if no cached analysis
  const inputs = loadInputs();
  const scores = scoreDimensions(inputs);
  const insights = computeInsights(inputs, scores);
  res.json(insights);
});

/**
 * GET /api/analyze/tags
 * Full tag cloud across all inputs, sorted by frequency.
 * Includes per-dimension tag breakdown.
 */
router.get("/analyze/tags", async (_req, res): Promise<void> => {
  const inputs = loadInputs();

  const allItemTags: { tag: string; source: string }[] = [];

  for (const item of inputs.brainstorm) {
    for (const tag of item.tags) {
      allItemTags.push({ tag: tag.toLowerCase(), source: `brainstorm:${item.type}` });
    }
    if (item.enrichment?.extractedTags) {
      for (const tag of item.enrichment.extractedTags) {
        allItemTags.push({ tag: tag.toLowerCase(), source: "brainstorm:enriched" });
      }
    }
  }

  for (const integ of inputs.integrations) {
    for (const tag of integ.tags ?? []) {
      allItemTags.push({ tag: tag.toLowerCase(), source: `integration:${integ.type}` });
    }
    for (const cat of integ.enrichment?.categories ?? []) {
      allItemTags.push({ tag: cat.toLowerCase(), source: `integration:category` });
    }
  }

  for (const fw of inputs.frameworks) {
    for (const tag of fw.tags) {
      allItemTags.push({ tag: tag.toLowerCase(), source: `framework:${fw.type}` });
    }
  }

  // Frequency count
  const freq = new Map<string, number>();
  for (const { tag } of allItemTags) {
    freq.set(tag, (freq.get(tag) ?? 0) + 1);
  }

  // Source breakdown per tag
  const sourceMap = new Map<string, Set<string>>();
  for (const { tag, source } of allItemTags) {
    if (!sourceMap.has(tag)) sourceMap.set(tag, new Set());
    sourceMap.get(tag)!.add(source);
  }

  const cloud = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([tag, count]) => ({
      tag,
      count,
      sources: [...(sourceMap.get(tag) ?? [])],
    }));

  res.json({
    total: cloud.length,
    tags: cloud,
    inputSummary: {
      brainstormItems: inputs.brainstorm.length,
      integrations: inputs.integrations.length,
      frameworks: inputs.frameworks.length,
    },
  });
});

/**
 * GET /api/analyze/entities
 * Named entities (people, organizations, places, hashtags) extracted
 * across all inputs.
 */
router.get("/analyze/entities", async (_req, res): Promise<void> => {
  const inputs = loadInputs();

  const people = new Map<string, number>();
  const organizations = new Map<string, number>();
  const places = new Map<string, number>();
  const hashtags = new Map<string, number>();
  const mentions = new Map<string, number>();

  function tally(map: Map<string, number>, items: string[]): void {
    for (const item of items) {
      map.set(item, (map.get(item) ?? 0) + 1);
    }
  }

  for (const integ of inputs.integrations) {
    const e = integ.enrichment?.entities;
    if (e) {
      tally(people, e.people);
      tally(organizations, e.organizations);
      tally(places, e.places);
      tally(hashtags, e.hashtags);
      tally(mentions, e.mentions);
    }
  }

  for (const item of inputs.brainstorm) {
    const e = item.enrichment?.entities;
    if (e) {
      tally(people, e.people);
      tally(organizations, e.organizations);
      tally(places, e.places);
      tally(hashtags, e.hashtags);
      tally(mentions, e.mentions);
    }
  }

  // Include identity region as a place
  if (inputs.identity?.region) {
    tally(places, [inputs.identity.region]);
  }

  function sortedMap(map: Map<string, number>): { name: string; count: number }[] {
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
  }

  res.json({
    people: sortedMap(people),
    organizations: sortedMap(organizations),
    places: sortedMap(places),
    hashtags: sortedMap(hashtags),
    mentions: sortedMap(mentions),
    totalEntities:
      people.size + organizations.size + places.size + hashtags.size + mentions.size,
  });
});

export default router;
