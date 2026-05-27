import { fetchUrl } from "./fetcher";
import { extractFromHtml } from "./html-extractor";
import { extractFromRss } from "./rss-extractor";
import { extractTags, extractTopics } from "./tag-extractor";
import { extractJsonLd } from "./json-ld-extractor";
import { extractEntities, type ExtractedEntities } from "./entity-extractor";
import { fetchSpecialty, detectSpecialty } from "./url-specialist";
import { getAuthorityProfile } from "./source-authority";
import { logger } from "../logger";

export interface SyncResult {
  success: boolean;
  tags: string[];
  topics: string[];
  title: string | null;
  description: string | null;
  author: string | null;
  itemCount: number | null;
  freshnessScore: number;       // 0–1
  authorityScore: number;       // 1–3
  specialty: string;            // detected URL type
  entities: ExtractedEntities;
  categories: string[];         // from RSS or JSON-LD genre
  publishedAt: string | null;
  error: string | null;
  syncedAt: string;
}

/**
 * Normalise a short phrase into a clean tag candidate.
 * Returns null if the phrase looks like a sentence (>4 words) or is too long/short.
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

const EMPTY_ENTITIES: ExtractedEntities = {
  people: [], organizations: [], places: [],
  hashtags: [], mentions: [], urls: [],
};

export async function syncIntegration(
  type: string,
  url: string,
  name: string,
): Promise<SyncResult> {
  const syncedAt = new Date().toISOString();
  const authority = getAuthorityProfile(url);

  try {
    if (type === "rss") {
      return await syncRss(url, name, authority.score, syncedAt);
    }
    return await syncUrl(url, name, authority.score, syncedAt);
  } catch (err: unknown) {
    const error = err instanceof Error ? err.message : String(err);
    logger.warn({ url, type, error }, "Integration sync failed");
    return {
      success: false,
      tags: [], topics: [], categories: [],
      title: null, description: null, author: null,
      itemCount: null, freshnessScore: 0,
      authorityScore: authority.score,
      specialty: "generic",
      entities: EMPTY_ENTITIES,
      publishedAt: null, error, syncedAt,
    };
  }
}

async function syncRss(
  url: string,
  name: string,
  authorityScore: number,
  syncedAt: string,
): Promise<SyncResult> {
  const result = await extractFromRss(url);
  const topics = extractTopics(result.combinedText);
  const bodyTags = extractTags(result.combinedText, 25);

  // Short phrases from item titles (≤4 words after splitting on punctuation)
  const titlePhrases = result.itemTitles
    .flatMap((t) =>
      t.split(/[:\-–—,|]+/).map((p) => p.trim()).filter(Boolean),
    )
    .concat(result.itemTitles)
    .map(normalisePhrase)
    .filter((p): p is string => p !== null);

  // Feed categories as tags
  const catTags = result.categories.map((c) => c.trim()).filter((c) => c.length > 2);

  const allTags = [...new Set([...catTags, ...bodyTags, ...titlePhrases])].slice(0, 35);

  const entities = extractEntities(result.combinedText);

  logger.info(
    { url, tagCount: allTags.length, freshnessScore: result.freshnessScore },
    "RSS sync complete",
  );

  return {
    success: true,
    tags: allTags,
    topics,
    categories: result.categories,
    title: result.feedTitle,
    description: result.feedDescription,
    author: null,
    itemCount: result.itemCount,
    freshnessScore: result.freshnessScore,
    authorityScore,
    specialty: "rss",
    entities,
    publishedAt: result.freshestItemDate,
    error: null,
    syncedAt,
  };
}

async function syncUrl(
  url: string,
  name: string,
  authorityScore: number,
  syncedAt: string,
): Promise<SyncResult> {
  const specialty = detectSpecialty(url);

  // For known platforms, use the structured public API first
  if (specialty !== "generic") {
    const specialtyData = await fetchSpecialty(url);
    const topics = [...new Set([...specialtyData.topics, ...extractTopics(specialtyData.description ?? specialtyData.title ?? name)])];
    const allTags = [
      ...new Set([...specialtyData.tags, name.toLowerCase().split(" ")].flat()),
    ].slice(0, 25);
    const entities = extractEntities(
      [specialtyData.title ?? "", specialtyData.description ?? ""].join(" "),
    );

    return {
      success: specialtyData.tags.length > 0 || specialtyData.title !== null,
      tags: allTags,
      topics,
      categories: [],
      title: specialtyData.title,
      description: specialtyData.description,
      author: specialtyData.author,
      itemCount: null,
      freshnessScore: specialtyData.publishedAt
        ? computeUrlFreshness(specialtyData.publishedAt)
        : 0.5,
      authorityScore: Math.max(authorityScore, specialtyData.authorityBoost),
      specialty,
      entities,
      publishedAt: specialtyData.publishedAt,
      error: null,
      syncedAt,
    };
  }

  // Generic URL — fetch HTML
  const fetched = await fetchUrl(url);

  if (!fetched.ok) {
    return {
      success: false,
      tags: [], topics: [], categories: [],
      title: null, description: null, author: null,
      itemCount: null, freshnessScore: 0,
      authorityScore,
      specialty: "generic",
      entities: EMPTY_ENTITIES,
      publishedAt: null,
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
  let publishedAt: string | null = null;
  let categories: string[] = [];
  let author: string | null = null;

  if (isHtml) {
    // HTML extractor
    const htmlData = extractFromHtml(fetched.body, url);
    bodyText = htmlData.bodyText;
    title = htmlData.ogTitle ?? htmlData.title;
    description = htmlData.ogDescription ?? htmlData.description;
    structuredPhrases = htmlData.keywords
      .map(normalisePhrase)
      .filter((p): p is string => p !== null);

    // JSON-LD enrichment
    const jsonLd = extractJsonLd(fetched.body);
    title = title ?? jsonLd.name;
    description = description ?? jsonLd.description;
    publishedAt = jsonLd.datePublished ?? jsonLd.dateModified;
    author = jsonLd.author;
    categories = [...jsonLd.genre, ...jsonLd.about]
      .map((c) => c.toLowerCase())
      .filter((c) => c.length > 2);

    // JSON-LD keywords are high-signal — include directly
    const jsonLdPhrases = [...jsonLd.keywords, ...jsonLd.genre, ...jsonLd.about]
      .map(normalisePhrase)
      .filter((p): p is string => p !== null);
    structuredPhrases = [...new Set([...structuredPhrases, ...jsonLdPhrases])];
  }

  const textForAnalysis = [name, title ?? "", description ?? "", bodyText]
    .join(" ")
    .slice(0, 10000);

  const bodyTags = extractTags(textForAnalysis, 25);
  const topics = extractTopics(textForAnalysis);
  const entities = extractEntities(textForAnalysis.slice(0, 4000));

  const allTags = [...new Set([...structuredPhrases, ...bodyTags])].slice(0, 30);

  const freshnessScore = publishedAt ? computeUrlFreshness(publishedAt) : 0.5;

  logger.info({ url, specialty, tagCount: allTags.length, authorityScore }, "URL sync complete");

  return {
    success: true,
    tags: allTags,
    topics,
    categories,
    title,
    description,
    author,
    itemCount: null,
    freshnessScore,
    authorityScore,
    specialty: "generic",
    entities,
    publishedAt,
    error: null,
    syncedAt,
  };
}

function computeUrlFreshness(dateStr: string): number {
  const age = Date.now() - new Date(dateStr).getTime();
  const days = age / (1000 * 60 * 60 * 24);
  if (days <= 7) return 0.9;
  if (days <= 30) return 0.7;
  if (days <= 90) return 0.5;
  if (days <= 365) return 0.3;
  return 0.1;
}
