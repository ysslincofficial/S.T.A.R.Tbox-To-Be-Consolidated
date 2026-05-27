import Parser from "rss-parser";

export interface RssItem {
  title: string;
  description: string;
  pubDate: string | null;
  link: string | null;
  categories: string[];
  ageHours: number | null;
}

export interface RssExtractResult {
  feedTitle: string | null;
  feedDescription: string | null;
  feedLink: string | null;
  itemCount: number;
  combinedText: string;
  itemTitles: string[];
  itemDescriptions: string[];
  items: RssItem[];
  freshestItemDate: string | null;
  freshnessScore: number;   // 0–1: how recent the most recent article is
  categories: string[];     // all unique feed categories
}

const parser = new Parser({
  timeout: 10000,
  headers: {
    "User-Agent": "Mozilla/5.0 (compatible; AnalysisPlatform/1.0)",
  },
  customFields: {
    item: [
      ["category", "category"],
      ["itunes:keywords", "itunesKeywords"],
      ["itunes:subtitle", "itunesSubtitle"],
      ["itunes:author", "itunesAuthor"],
      ["media:keywords", "mediaKeywords"],
    ],
  },
});

function computeFreshnessScore(pubDate: string): number {
  const age = Date.now() - new Date(pubDate).getTime();
  const hours = age / (1000 * 60 * 60);
  if (hours <= 24) return 1.0;
  if (hours <= 72) return 0.8;
  if (hours <= 168) return 0.6;   // 1 week
  if (hours <= 720) return 0.4;   // 1 month
  if (hours <= 2160) return 0.2;  // 3 months
  return 0.1;
}

function ageInHours(pubDate: string | null | undefined): number | null {
  if (!pubDate) return null;
  const t = new Date(pubDate).getTime();
  if (isNaN(t)) return null;
  return Math.round((Date.now() - t) / (1000 * 60 * 60));
}

export async function extractFromRss(url: string): Promise<RssExtractResult> {
  const feed = await parser.parseURL(url);

  const rawItems = feed.items ?? [];

  const items: RssItem[] = rawItems.slice(0, 50).map((item) => {
    const raw = item as unknown as Record<string, unknown>;
    const cats: string[] = [];
    if (Array.isArray(raw.category)) cats.push(...(raw.category as string[]));
    else if (typeof raw.category === "string") cats.push(raw.category);

    const itunesKw = typeof raw.itunesKeywords === "string"
      ? raw.itunesKeywords.split(",").map((k: string) => k.trim())
      : [];
    cats.push(...itunesKw);

    const description = (
      item.contentSnippet ?? item.content ?? item.summary ?? ""
    )
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 500);

    return {
      title: item.title ?? "",
      description,
      pubDate: item.pubDate ?? item.isoDate ?? null,
      link: item.link ?? null,
      categories: [...new Set(cats.filter(Boolean))],
      ageHours: ageInHours(item.pubDate ?? item.isoDate),
    };
  });

  const itemTitles = items.map((i) => i.title).filter(Boolean);
  const itemDescriptions = items.map((i) => i.description).filter(Boolean);

  const allCategories = [
    ...new Set(items.flatMap((i) => i.categories).map((c) => c.toLowerCase())),
  ];

  const combinedText = [
    feed.title ?? "",
    feed.description ?? "",
    ...itemTitles,
    ...itemDescriptions.slice(0, 20),
    ...allCategories,
  ].join(" ");

  // Freshness: use the most recent item
  const publishedDates = items
    .map((i) => i.pubDate)
    .filter(Boolean)
    .map((d) => new Date(d!).getTime())
    .filter((t) => !isNaN(t));

  const newestDate = publishedDates.length > 0
    ? new Date(Math.max(...publishedDates)).toISOString()
    : null;

  const freshnessScore = newestDate ? computeFreshnessScore(newestDate) : 0.3;

  return {
    feedTitle: feed.title ?? null,
    feedDescription: feed.description ?? null,
    feedLink: feed.link ?? null,
    itemCount: rawItems.length,
    combinedText,
    itemTitles,
    itemDescriptions,
    items,
    freshestItemDate: newestDate,
    freshnessScore,
    categories: allCategories,
  };
}
