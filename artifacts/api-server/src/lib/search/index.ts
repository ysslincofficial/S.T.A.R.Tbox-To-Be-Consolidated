/**
 * Full-text search index
 *
 * Stores the complete text of every item at index time — no truncation,
 * no summarization. Indexing tokenizes the full content into searchable
 * terms. The source content itself lives in the collection records.
 *
 * Index is persisted to local-data/__search-index.json and rebuilt
 * incrementally as items are added, updated, or removed.
 */

import fs from "fs";
import path from "path";

const DATA_DIR = path.resolve(process.cwd(), "local-data");
const INDEX_FILE = path.join(DATA_DIR, "__search-index.json");

const STOP_WORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with",
  "by","from","is","are","was","were","be","been","being","have","has",
  "had","do","does","did","will","would","could","should","may","might",
  "shall","can","need","dare","ought","used","this","that","these","those",
  "it","its","i","you","he","she","we","they","what","which","who","whom",
  "not","no","nor","so","yet","both","either","neither","as","if","then",
]);

export interface IndexedItemMeta {
  collection: string;
  title: string;
  type: string;
  createdAt: string;
  indexedAt: string;
  termCount: number;
}

interface SearchIndex {
  meta: Record<string, IndexedItemMeta>;
  termIndex: Record<string, string[]>;   // term → [itemId, ...]
  termFreq: Record<string, Record<string, number>>;  // itemId → { term → count }
}

export interface SearchResult {
  id: string;
  collection: string;
  title: string;
  type: string;
  createdAt: string;
  score: number;
  matchedTerms: string[];
}

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function loadIndex(): SearchIndex {
  ensureDir();
  if (!fs.existsSync(INDEX_FILE)) {
    return { meta: {}, termIndex: {}, termFreq: {} };
  }
  try {
    return JSON.parse(fs.readFileSync(INDEX_FILE, "utf-8")) as SearchIndex;
  } catch {
    return { meta: {}, termIndex: {}, termFreq: {} };
  }
}

function saveIndex(idx: SearchIndex): void {
  ensureDir();
  fs.writeFileSync(INDEX_FILE, JSON.stringify(idx), "utf-8");
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\s\-_.,;:!?()[\]{}<>"'/\\|@#$%^&*+=~`]+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

/**
 * Index a single item. Accepts the full text — no truncation applied here.
 * Call this whenever an item is created or updated.
 */
export function indexItem(
  id: string,
  collection: string,
  title: string,
  fullText: string,
  type: string,
  createdAt: string,
): void {
  const idx = loadIndex();

  // Remove any existing entry for this id first
  _removeItem(idx, id);

  const tokens = tokenize(fullText);
  const freq: Record<string, number> = {};
  for (const token of tokens) {
    freq[token] = (freq[token] ?? 0) + 1;
  }

  // Update inverted index
  for (const term of Object.keys(freq)) {
    if (!idx.termIndex[term]) idx.termIndex[term] = [];
    if (!idx.termIndex[term].includes(id)) {
      idx.termIndex[term].push(id);
    }
  }

  idx.termFreq[id] = freq;
  idx.meta[id] = {
    collection,
    title,
    type,
    createdAt,
    indexedAt: new Date().toISOString(),
    termCount: Object.keys(freq).length,
  };

  saveIndex(idx);
}

function _removeItem(idx: SearchIndex, id: string): void {
  const oldFreq = idx.termFreq[id];
  if (oldFreq) {
    for (const term of Object.keys(oldFreq)) {
      if (idx.termIndex[term]) {
        idx.termIndex[term] = idx.termIndex[term].filter((i) => i !== id);
        if (idx.termIndex[term].length === 0) delete idx.termIndex[term];
      }
    }
    delete idx.termFreq[id];
  }
  delete idx.meta[id];
}

/**
 * Remove an item from the index. Call when an item is deleted.
 */
export function removeFromIndex(id: string): void {
  const idx = loadIndex();
  _removeItem(idx, id);
  saveIndex(idx);
}

/**
 * Search the index. Returns results ranked by TF score.
 * Supports AND mode (all terms must match) and OR mode (any term matches).
 */
export function searchIndex(
  query: string,
  options: {
    collection?: string;
    mode?: "and" | "or";
    limit?: number;
    offset?: number;
  } = {},
): { results: SearchResult[]; total: number } {
  const { collection, mode = "and", limit = 20, offset = 0 } = options;
  const idx = loadIndex();

  const queryTerms = tokenize(query);
  if (queryTerms.length === 0) {
    return { results: [], total: 0 };
  }

  // Find candidate item IDs
  const termMatches: Map<string, Set<string>> = new Map();
  for (const term of queryTerms) {
    // Exact match
    const exactIds = idx.termIndex[term] ?? [];
    // Prefix match (for partial queries)
    const prefixIds = Object.keys(idx.termIndex)
      .filter((t) => t.startsWith(term) && t !== term)
      .flatMap((t) => idx.termIndex[t]);

    const allIds = [...new Set([...exactIds, ...prefixIds])];
    termMatches.set(term, new Set(allIds));
  }

  // Collect candidate IDs
  let candidateIds: string[];
  if (mode === "and") {
    // All terms must match
    candidateIds = [...(termMatches.values().next().value ?? new Set<string>())].filter(
      (id) => queryTerms.every((t) => termMatches.get(t)?.has(id)),
    );
  } else {
    // Any term matches
    const union = new Set<string>();
    for (const ids of termMatches.values()) {
      for (const id of ids) union.add(id);
    }
    candidateIds = [...union];
  }

  // Filter by collection if specified
  if (collection) {
    candidateIds = candidateIds.filter(
      (id) => idx.meta[id]?.collection === collection,
    );
  }

  // Score: sum of TF for matched terms
  const scored: SearchResult[] = candidateIds
    .filter((id) => idx.meta[id])
    .map((id) => {
      const meta = idx.meta[id];
      const freq = idx.termFreq[id] ?? {};
      const matchedTerms = queryTerms.filter((t) => {
        return Object.keys(freq).some((f) => f === t || f.startsWith(t));
      });
      const score = matchedTerms.reduce((sum, t) => {
        const exact = freq[t] ?? 0;
        const prefix = Object.entries(freq)
          .filter(([k]) => k.startsWith(t) && k !== t)
          .reduce((s, [, v]) => s + v * 0.5, 0);
        return sum + exact + prefix;
      }, 0);
      return {
        id,
        collection: meta.collection,
        title: meta.title,
        type: meta.type,
        createdAt: meta.createdAt,
        score,
        matchedTerms,
      };
    })
    .sort((a, b) => b.score - a.score);

  const total = scored.length;
  return {
    results: scored.slice(offset, offset + limit),
    total,
  };
}

/**
 * Return all indexed items for a collection, sorted by createdAt desc.
 * Used by inventory browse.
 */
export function listIndexed(
  collection?: string,
  limit = 50,
  offset = 0,
): { items: (IndexedItemMeta & { id: string })[]; total: number } {
  const idx = loadIndex();
  let entries = Object.entries(idx.meta).map(([id, meta]) => ({ id, ...meta }));
  if (collection) {
    entries = entries.filter((e) => e.collection === collection);
  }
  entries.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  return {
    items: entries.slice(offset, offset + limit),
    total: entries.length,
  };
}

/**
 * Group all indexed items into submission rounds (by ISO week).
 */
export function listRounds(): {
  round: string;
  weekOf: string;
  itemCount: number;
  collections: Record<string, number>;
}[] {
  const idx = loadIndex();
  const rounds = new Map<
    string,
    { weekOf: string; itemCount: number; collections: Record<string, number> }
  >();

  for (const [, meta] of Object.entries(idx.meta)) {
    const d = new Date(meta.createdAt);
    const year = d.getUTCFullYear();
    // ISO week number
    const startOfYear = new Date(Date.UTC(year, 0, 1));
    const weekNum = Math.ceil(
      ((d.getTime() - startOfYear.getTime()) / 86400000 + startOfYear.getUTCDay() + 1) / 7,
    );
    const key = `${year}-W${String(weekNum).padStart(2, "0")}`;

    // Monday of that week
    const dayOfWeek = d.getUTCDay() || 7;
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - dayOfWeek + 1);

    if (!rounds.has(key)) {
      rounds.set(key, {
        weekOf: monday.toISOString().split("T")[0],
        itemCount: 0,
        collections: {},
      });
    }
    const r = rounds.get(key)!;
    r.itemCount++;
    r.collections[meta.collection] = (r.collections[meta.collection] ?? 0) + 1;
  }

  return [...rounds.entries()]
    .map(([round, data]) => ({ round, ...data }))
    .sort((a, b) => b.round.localeCompare(a.round));
}
