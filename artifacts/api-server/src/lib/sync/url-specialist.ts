/**
 * Specialized handlers for known URL types that have structured public APIs
 * or well-known data formats — no auth keys required.
 */

import { logger } from "../logger";

export type UrlSpecialty =
  | "youtube"
  | "github"
  | "arxiv"
  | "pubmed"
  | "podcast"
  | "wikipedia"
  | "github-gist"
  | "generic";

export interface SpecialtyMetadata {
  specialty: UrlSpecialty;
  title: string | null;
  description: string | null;
  author: string | null;
  tags: string[];
  topics: string[];
  language: string | null;
  publishedAt: string | null;
  authorityBoost: number; // multiplier 1-3
  raw: Record<string, unknown>;
}

export function detectSpecialty(url: string): UrlSpecialty {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "youtu.be") return "youtube";
    if (host === "github.com" && u.pathname.split("/").filter(Boolean).length === 2) return "github";
    if (host === "gist.github.com") return "github-gist";
    if (host === "arxiv.org") return "arxiv";
    if (host === "pubmed.ncbi.nlm.nih.gov" || host === "ncbi.nlm.nih.gov") return "pubmed";
    if (host === "en.wikipedia.org" || host === "wikipedia.org") return "wikipedia";
  } catch {
    // ignore malformed URLs
  }
  return "generic";
}

const TIMEOUT_MS = 10000;

async function fetchJson<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; AnalysisPlatform/1.0)",
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// YouTube oEmbed (no API key needed)
// ---------------------------------------------------------------------------
interface YoutubeOEmbed {
  title?: string;
  author_name?: string;
  provider_name?: string;
}

async function fetchYoutube(url: string): Promise<SpecialtyMetadata> {
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
  const data = await fetchJson<YoutubeOEmbed>(oembedUrl);

  const title = data?.title ?? null;
  const author = data?.author_name ?? null;

  // Extract tags from title words
  const tags: string[] = [];
  if (title) {
    // Add the full title if short enough, plus individual meaningful words
    if (title.length <= 60) tags.push(title.toLowerCase());
  }
  if (author) tags.push(author.toLowerCase());

  logger.info({ url, title }, "YouTube oEmbed fetched");
  return {
    specialty: "youtube",
    title,
    description: null,
    author,
    tags,
    topics: ["film & video", "media & journalism"],
    language: null,
    publishedAt: null,
    authorityBoost: 1.2,
    raw: (data as Record<string, unknown>) ?? {},
  };
}

// ---------------------------------------------------------------------------
// GitHub public API (no auth for public repos — 60 req/hr unauthenticated)
// ---------------------------------------------------------------------------
interface GithubRepo {
  name?: string;
  full_name?: string;
  description?: string;
  language?: string;
  topics?: string[];
  stargazers_count?: number;
  forks_count?: number;
  pushed_at?: string;
  homepage?: string;
}

async function fetchGithub(url: string): Promise<SpecialtyMetadata> {
  const match = url.match(/github\.com\/([^/]+)\/([^/?#]+)/);
  if (!match) return genericMeta("github");

  const [, owner, repo] = match;
  const apiUrl = `https://api.github.com/repos/${owner}/${repo.replace(/\.git$/, "")}`;
  const data = await fetchJson<GithubRepo>(apiUrl);

  const title = data?.full_name ?? `${owner}/${repo}`;
  const description = data?.description ?? null;
  const language = data?.language ?? null;
  const topics: string[] = [...(data?.topics ?? [])];
  if (language) topics.push(language.toLowerCase());

  const tags = [
    ...(data?.topics ?? []),
    ...(language ? [language.toLowerCase()] : []),
    "open source",
    "software",
  ].filter(Boolean);

  logger.info({ url, title, language, topics: topics.length }, "GitHub repo fetched");
  return {
    specialty: "github",
    title,
    description,
    author: owner ?? null,
    tags,
    topics: ["technology"],
    language,
    publishedAt: data?.pushed_at ?? null,
    authorityBoost: 1.5,
    raw: (data as Record<string, unknown>) ?? {},
  };
}

// ---------------------------------------------------------------------------
// arXiv API (completely open, no auth)
// ---------------------------------------------------------------------------
interface ArxivEntry {
  title?: string;
  summary?: string;
  author?: string | string[];
  published?: string;
  category?: string | string[];
}

async function fetchArxiv(url: string): Promise<SpecialtyMetadata> {
  // Extract paper ID from URL like https://arxiv.org/abs/2301.12345
  const match = url.match(/arxiv\.org\/(?:abs|pdf)\/([0-9.]+)/);
  if (!match) return genericMeta("arxiv");

  const paperId = match[1];
  const apiUrl = `https://export.arxiv.org/api/query?id_list=${paperId}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let xmlText = "";
  try {
    const res = await fetch(apiUrl, { signal: controller.signal });
    if (res.ok) xmlText = await res.text();
  } catch {
    // fallback
  } finally {
    clearTimeout(timer);
  }

  // Minimal XML parsing via regex — no parser needed for this simple structure
  const titleMatch = xmlText.match(/<title>([^<]+)<\/title>/);
  const summaryMatch = xmlText.match(/<summary>([^<]+)<\/summary>/);
  const categoryMatches = [...xmlText.matchAll(/term="([^"]+)"/g)].map((m) => m[1]);
  const publishedMatch = xmlText.match(/<published>([^<]+)<\/published>/);

  const title = titleMatch?.[1]?.replace(/\s+/g, " ").trim() ?? null;
  const description = summaryMatch?.[1]?.replace(/\s+/g, " ").trim().slice(0, 400) ?? null;
  const categories = categoryMatches.filter((c) => c.includes(".")).slice(0, 5);

  const tags = [...categories, "research", "academic", "paper"].filter(Boolean);

  logger.info({ url, paperId, title }, "arXiv paper fetched");
  return {
    specialty: "arxiv",
    title,
    description,
    author: null,
    tags,
    topics: ["education", "technology"],
    language: null,
    publishedAt: publishedMatch?.[1] ?? null,
    authorityBoost: 2.5,
    raw: { paperId, categories, title, description },
  };
}

// ---------------------------------------------------------------------------
// Wikipedia REST API (open, no auth)
// ---------------------------------------------------------------------------
interface WikipediaSummary {
  title?: string;
  extract?: string;
  description?: string;
  categories?: { type: string; title: string }[];
}

async function fetchWikipedia(url: string): Promise<SpecialtyMetadata> {
  // Extract article title from URL
  const match = url.match(/wikipedia\.org\/wiki\/([^#?]+)/);
  if (!match) return genericMeta("wikipedia");

  const articleTitle = decodeURIComponent(match[1]);
  const apiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(articleTitle)}`;
  const data = await fetchJson<WikipediaSummary>(apiUrl);

  const title = data?.title ?? articleTitle.replace(/_/g, " ");
  const description = data?.extract?.slice(0, 400) ?? null;
  const tags = [
    articleTitle.toLowerCase().replace(/_/g, " "),
    ...(data?.description ? [data.description.toLowerCase()] : []),
    "reference",
    "knowledge",
  ];

  logger.info({ url, title }, "Wikipedia summary fetched");
  return {
    specialty: "wikipedia",
    title,
    description,
    author: null,
    tags,
    topics: ["education"],
    language: null,
    publishedAt: null,
    authorityBoost: 2.0,
    raw: (data as Record<string, unknown>) ?? {},
  };
}

// ---------------------------------------------------------------------------
// Fallback
// ---------------------------------------------------------------------------
function genericMeta(specialty: UrlSpecialty = "generic"): SpecialtyMetadata {
  return {
    specialty,
    title: null,
    description: null,
    author: null,
    tags: [],
    topics: [],
    language: null,
    publishedAt: null,
    authorityBoost: 1.0,
    raw: {},
  };
}

// ---------------------------------------------------------------------------
// Main dispatcher
// ---------------------------------------------------------------------------
export async function fetchSpecialty(url: string): Promise<SpecialtyMetadata> {
  const specialty = detectSpecialty(url);
  try {
    switch (specialty) {
      case "youtube":       return await fetchYoutube(url);
      case "github":        return await fetchGithub(url);
      case "arxiv":         return await fetchArxiv(url);
      case "wikipedia":     return await fetchWikipedia(url);
      default:              return genericMeta(specialty);
    }
  } catch (err) {
    logger.warn({ url, specialty, err }, "Specialty fetch failed — returning generic");
    return genericMeta(specialty);
  }
}
