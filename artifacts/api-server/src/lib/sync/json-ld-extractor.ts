/**
 * Extracts Schema.org JSON-LD structured data from HTML pages.
 * This gives us strongly typed metadata that the page author intended
 * to be machine-readable — much higher signal than scraping body text.
 */
import * as cheerio from "cheerio";

export interface JsonLdResult {
  type: string | null;
  name: string | null;
  description: string | null;
  keywords: string[];
  author: string | null;
  datePublished: string | null;
  dateModified: string | null;
  about: string[];
  genre: string[];
  locationName: string | null;
  organizationName: string | null;
}

const EMPTY: JsonLdResult = {
  type: null,
  name: null,
  description: null,
  keywords: [],
  author: null,
  datePublished: null,
  dateModified: null,
  about: [],
  genre: [],
  locationName: null,
  organizationName: null,
};

type JsonLdNode = Record<string, unknown>;

function getString(obj: JsonLdNode, key: string): string | null {
  const val = obj[key];
  if (typeof val === "string") return val.trim() || null;
  if (Array.isArray(val) && typeof val[0] === "string") return val[0].trim() || null;
  if (typeof val === "object" && val !== null) {
    const inner = val as JsonLdNode;
    if (typeof inner.name === "string") return inner.name.trim() || null;
  }
  return null;
}

function getStringArray(obj: JsonLdNode, key: string): string[] {
  const val = obj[key];
  if (!val) return [];
  const arr = Array.isArray(val) ? val : [val];
  return arr
    .map((v): string | null => {
      if (typeof v === "string") return v.trim();
      if (typeof v === "object" && v !== null) {
        const inner = v as JsonLdNode;
        return typeof inner.name === "string" ? inner.name.trim() : null;
      }
      return null;
    })
    .filter((s): s is string => s !== null && s.length > 0);
}

function parseNode(node: JsonLdNode): JsonLdResult {
  const typeRaw = node["@type"];
  const type = Array.isArray(typeRaw) ? String(typeRaw[0]) : typeof typeRaw === "string" ? typeRaw : null;

  // Keywords can be comma-separated string or array
  const kwRaw = node["keywords"];
  let keywords: string[] = [];
  if (typeof kwRaw === "string") {
    keywords = kwRaw.split(",").map((k) => k.trim()).filter(Boolean);
  } else {
    keywords = getStringArray(node, "keywords");
  }

  // Author
  const authorRaw = node["author"];
  let author: string | null = null;
  if (typeof authorRaw === "string") {
    author = authorRaw.trim() || null;
  } else if (typeof authorRaw === "object" && authorRaw !== null) {
    const a = authorRaw as JsonLdNode;
    author = typeof a.name === "string" ? a.name.trim() || null : null;
  } else if (Array.isArray(authorRaw) && authorRaw.length > 0) {
    const a = authorRaw[0] as JsonLdNode;
    author = typeof a.name === "string" ? a.name.trim() || null : null;
  }

  // Organization
  const publisherRaw = node["publisher"] ?? node["sourceOrganization"];
  let organizationName: string | null = null;
  if (typeof publisherRaw === "object" && publisherRaw !== null) {
    const p = publisherRaw as JsonLdNode;
    organizationName = typeof p.name === "string" ? p.name.trim() || null : null;
  } else if (typeof publisherRaw === "string") {
    organizationName = publisherRaw.trim() || null;
  }

  // Location
  const locationRaw = node["locationCreated"] ?? node["location"] ?? node["contentLocation"];
  let locationName: string | null = null;
  if (typeof locationRaw === "object" && locationRaw !== null) {
    const l = locationRaw as JsonLdNode;
    locationName = typeof l.name === "string" ? l.name.trim() || null : null;
  } else if (typeof locationRaw === "string") {
    locationName = locationRaw.trim() || null;
  }

  return {
    type,
    name: getString(node, "name") ?? getString(node, "headline"),
    description: getString(node, "description") ?? getString(node, "abstract"),
    keywords,
    author,
    datePublished: getString(node, "datePublished"),
    dateModified: getString(node, "dateModified"),
    about: getStringArray(node, "about"),
    genre: getStringArray(node, "genre"),
    locationName,
    organizationName,
  };
}

export function extractJsonLd(html: string): JsonLdResult {
  try {
    const $ = cheerio.load(html);
    const scripts: string[] = [];
    $('script[type="application/ld+json"]').each((_, el) => {
      const text = $(el).html();
      if (text) scripts.push(text);
    });

    if (scripts.length === 0) return EMPTY;

    const results: JsonLdResult[] = [];

    for (const script of scripts) {
      try {
        const parsed = JSON.parse(script) as JsonLdNode | JsonLdNode[];
        const nodes: JsonLdNode[] = Array.isArray(parsed) ? parsed : [parsed];

        for (const node of nodes) {
          // Handle @graph
          if (Array.isArray(node["@graph"])) {
            for (const subNode of node["@graph"] as JsonLdNode[]) {
              results.push(parseNode(subNode));
            }
          } else {
            results.push(parseNode(node));
          }
        }
      } catch {
        // skip invalid JSON-LD blocks
      }
    }

    if (results.length === 0) return EMPTY;

    // Merge all results, preferring the first non-null value for each field
    const merged: JsonLdResult = { ...EMPTY };
    for (const r of results) {
      merged.type = merged.type ?? r.type;
      merged.name = merged.name ?? r.name;
      merged.description = merged.description ?? r.description;
      merged.keywords = [...new Set([...merged.keywords, ...r.keywords])];
      merged.author = merged.author ?? r.author;
      merged.datePublished = merged.datePublished ?? r.datePublished;
      merged.dateModified = merged.dateModified ?? r.dateModified;
      merged.about = [...new Set([...merged.about, ...r.about])];
      merged.genre = [...new Set([...merged.genre, ...r.genre])];
      merged.locationName = merged.locationName ?? r.locationName;
      merged.organizationName = merged.organizationName ?? r.organizationName;
    }

    return merged;
  } catch {
    return EMPTY;
  }
}
