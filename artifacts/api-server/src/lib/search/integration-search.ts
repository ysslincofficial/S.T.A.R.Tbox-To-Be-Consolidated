/**
 * Integration pass-through search
 *
 * When a source is connected via integrations, this module allows the user
 * to search the live content of that source directly — not just the ingested
 * snapshot. The system acts as a search proxy into the connected external source.
 *
 * Supported: url, rss
 * Stubbed (ready for implementation): api, database, github, youtube, podcast, academic
 */

import type { Integration } from "../algorithm/types";

export interface IntegrationSearchResult {
  title: string;
  url: string | null;
  excerpt: string;
  publishedAt: string | null;
  source: string;
}

export interface IntegrationSearchResponse {
  integrationId: string;
  integrationName: string;
  query: string;
  results: IntegrationSearchResult[];
  supported: boolean;
  message?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function extractTextFromHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function excerptAround(text: string, query: string, windowSize = 200): string {
  const lower = text.toLowerCase();
  const queryLower = query.toLowerCase();
  const idx = lower.indexOf(queryLower);
  if (idx < 0) return text.slice(0, windowSize) + (text.length > windowSize ? "…" : "");
  const start = Math.max(0, idx - windowSize / 2);
  const end = Math.min(text.length, idx + query.length + windowSize / 2);
  return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
}

function matchesQuery(text: string, query: string): boolean {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const lower = text.toLowerCase();
  return terms.some((t) => lower.includes(t));
}

// ---------------------------------------------------------------------------
// URL / webpage search
// ---------------------------------------------------------------------------

async function searchUrl(
  integration: Integration,
  query: string,
): Promise<IntegrationSearchResult[]> {
  try {
    const res = await fetch(integration.url, {
      headers: { "User-Agent": "STARTbox/1.0 (content indexer)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];

    const html = await res.text();
    const text = extractTextFromHtml(html);

    // Split into paragraphs and find matching ones
    const paragraphs = text
      .split(/\n{2,}|\.\s{2,}/)
      .map((p) => p.trim())
      .filter((p) => p.length > 40);

    const matching = paragraphs
      .filter((p) => matchesQuery(p, query))
      .slice(0, 5);

    if (matching.length === 0 && matchesQuery(text, query)) {
      return [
        {
          title: integration.name,
          url: integration.url,
          excerpt: excerptAround(text, query),
          publishedAt: integration.enrichment?.publishedAt ?? null,
          source: integration.url,
        },
      ];
    }

    return matching.map((p) => ({
      title: integration.name,
      url: integration.url,
      excerpt: p.slice(0, 400),
      publishedAt: integration.enrichment?.publishedAt ?? null,
      source: integration.url,
    }));
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// RSS feed search
// ---------------------------------------------------------------------------

async function searchRss(
  integration: Integration,
  query: string,
): Promise<IntegrationSearchResult[]> {
  try {
    const res = await fetch(integration.url, {
      headers: { "User-Agent": "STARTbox/1.0 (rss reader)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];

    const xml = await res.text();

    // Extract items from RSS/Atom
    const itemPattern = /<item[^>]*>([\s\S]*?)<\/item>|<entry[^>]*>([\s\S]*?)<\/entry>/gi;
    const titlePattern = /<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i;
    const descPattern = /<description[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>|<summary[^>]*>([\s\S]*?)<\/summary>/i;
    const linkPattern = /<link[^>]*>([^<]+)<\/link>|<link[^>]+href="([^"]+)"/i;
    const datePattern = /<pubDate[^>]*>([^<]+)<\/pubDate>|<published[^>]*>([^<]+)<\/published>|<updated[^>]*>([^<]+)<\/updated>/i;

    const results: IntegrationSearchResult[] = [];
    let match: RegExpExecArray | null;

    while ((match = itemPattern.exec(xml)) !== null && results.length < 10) {
      const itemXml = match[1] ?? match[2] ?? "";
      const titleMatch = titlePattern.exec(itemXml);
      const descMatch = descPattern.exec(itemXml);
      const linkMatch = linkPattern.exec(itemXml);
      const dateMatch = datePattern.exec(itemXml);

      const title = titleMatch
        ? extractTextFromHtml(titleMatch[1].trim())
        : "";
      const desc = descMatch
        ? extractTextFromHtml((descMatch[1] ?? descMatch[2] ?? "").trim())
        : "";
      const link = linkMatch ? (linkMatch[1] ?? linkMatch[2] ?? "").trim() : null;
      const pubDate = dateMatch
        ? (dateMatch[1] ?? dateMatch[2] ?? dateMatch[3] ?? "").trim()
        : null;

      const combined = `${title} ${desc}`;
      if (matchesQuery(combined, query)) {
        results.push({
          title: title || integration.name,
          url: link,
          excerpt: excerptAround(desc || title, query, 300),
          publishedAt: pubDate,
          source: integration.url,
        });
      }
    }

    return results;
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Stub handlers for types not yet implemented
// ---------------------------------------------------------------------------

function stubSearch(typeName: string): IntegrationSearchResult[] {
  void typeName;
  return [];
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export async function searchIntegration(
  integration: Integration,
  query: string,
): Promise<IntegrationSearchResponse> {
  const base = {
    integrationId: integration.id,
    integrationName: integration.name,
    query,
  };

  if (integration.status !== "active") {
    return {
      ...base,
      results: [],
      supported: false,
      message: "Integration is not active. Activate it to enable live search.",
    };
  }

  switch (integration.type) {
    case "url":
      return {
        ...base,
        results: await searchUrl(integration, query),
        supported: true,
      };

    case "rss":
      return {
        ...base,
        results: await searchRss(integration, query),
        supported: true,
      };

    case "api":
    case "database":
    case "github":
    case "youtube":
    case "podcast":
    case "academic":
      return {
        ...base,
        results: stubSearch(integration.type),
        supported: false,
        message: `Live search for ${integration.type} integrations is coming in a future release. Indexed tags and content are still searchable via /api/search.`,
      };

    default:
      return {
        ...base,
        results: [],
        supported: false,
        message: "Unknown integration type.",
      };
  }
}
