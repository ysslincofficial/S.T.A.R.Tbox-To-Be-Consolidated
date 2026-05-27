import { fetchUrl } from "./fetcher";
import { extractFromHtml } from "./html-extractor";
import { extractFromRss } from "./rss-extractor";
import { extractTags, extractTopics } from "./tag-extractor";
import { logger } from "../logger";

export interface SyncResult {
  success: boolean;
  tags: string[];
  topics: string[];
  title: string | null;
  description: string | null;
  itemCount: number | null;
  error: string | null;
  syncedAt: string;
}

export async function syncIntegration(
  type: string,
  url: string,
  name: string,
): Promise<SyncResult> {
  const syncedAt = new Date().toISOString();

  try {
    if (type === "rss") {
      return await syncRss(url, syncedAt);
    }
    return await syncUrl(url, name, syncedAt);
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    logger.warn({ url, type, error }, "Integration sync failed");
    return {
      success: false,
      tags: [],
      topics: [],
      title: null,
      description: null,
      itemCount: null,
      error,
      syncedAt,
    };
  }
}

/**
 * Normalise a short phrase into a clean tag candidate.
 * Returns null if the phrase is too long, too short, or looks like a
 * sentence (contains more than 4 words).
 */
function normalisePhrase(phrase: string): string | null {
  const cleaned = phrase
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned.split(" ").filter(Boolean);
  if (words.length === 0 || words.length > 4) return null;
  if (cleaned.length < 4 || cleaned.length > 50) return null;

  return cleaned;
}

async function syncRss(url: string, syncedAt: string): Promise<SyncResult> {
  const result = await extractFromRss(url);
  const topics = extractTopics(result.combinedText);
  const bodyTags = extractTags(result.combinedText, 25);

  // Pull short meaningful phrases from item titles (≤4 words)
  const titlePhrases = result.itemTitles
    .flatMap((title) => {
      // Split titles into shorter chunks at punctuation / connectors
      const parts = title.split(/[:\-–—,|]+/).map((p) => p.trim()).filter(Boolean);
      return [title, ...parts];
    })
    .map(normalisePhrase)
    .filter((p): p is string => p !== null);

  const allTags = [...new Set([...bodyTags, ...titlePhrases])].slice(0, 30);

  return {
    success: true,
    tags: allTags,
    topics,
    title: result.feedTitle,
    description: result.feedDescription,
    itemCount: result.itemCount,
    error: null,
    syncedAt,
  };
}

async function syncUrl(
  url: string,
  name: string,
  syncedAt: string,
): Promise<SyncResult> {
  const fetched = await fetchUrl(url);

  if (!fetched.ok) {
    return {
      success: false,
      tags: [],
      topics: [],
      title: null,
      description: null,
      itemCount: null,
      error: fetched.error ?? "Fetch failed",
      syncedAt,
    };
  }

  const isHtml =
    fetched.contentType.includes("text/html") ||
    fetched.contentType.includes("application/xhtml");

  let bodyText = fetched.body;
  let title: string | null = null;
  let description: string | null = null;
  let structuredPhrases: string[] = [];

  if (isHtml) {
    const extracted = extractFromHtml(fetched.body, url);
    bodyText = extracted.bodyText;
    title = extracted.ogTitle ?? extracted.title;
    description = extracted.ogDescription ?? extracted.description;

    // Build structured phrases from meta keywords and headings.
    // These are run through normalisePhrase so only short, clean terms survive.
    structuredPhrases = extracted.keywords
      .map(normalisePhrase)
      .filter((p): p is string => p !== null);
  }

  // Full text for frequency-based extraction — include name, title, description
  const textForAnalysis = [
    name,
    title ?? "",
    description ?? "",
    bodyText,
  ]
    .join(" ")
    .slice(0, 8000);

  const bodyTags = extractTags(textForAnalysis, 25);
  const topics = extractTopics(textForAnalysis);

  // Merge: structured phrases (single-occurrence but from authoritative positions)
  // plus frequency-extracted body tags
  const allTags = [...new Set([...structuredPhrases, ...bodyTags])].slice(0, 30);

  return {
    success: true,
    tags: allTags,
    topics,
    title,
    description,
    itemCount: null,
    error: null,
    syncedAt,
  };
}
