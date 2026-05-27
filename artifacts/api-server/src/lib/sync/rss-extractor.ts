import Parser from "rss-parser";

export interface RssExtractResult {
  feedTitle: string | null;
  feedDescription: string | null;
  itemCount: number;
  combinedText: string;
  itemTitles: string[];
  itemDescriptions: string[];
}

const parser = new Parser({
  timeout: 10000,
  headers: {
    "User-Agent": "Mozilla/5.0 (compatible; AnalysisPlatform/1.0)",
  },
});

export async function extractFromRss(url: string): Promise<RssExtractResult> {
  const feed = await parser.parseURL(url);

  const itemTitles = (feed.items ?? [])
    .map((item) => item.title ?? "")
    .filter(Boolean)
    .slice(0, 50);

  const itemDescriptions = (feed.items ?? [])
    .map((item) =>
      (item.contentSnippet ?? item.content ?? item.summary ?? "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 300),
    )
    .filter(Boolean)
    .slice(0, 20);

  const combinedText = [
    feed.title ?? "",
    feed.description ?? "",
    ...itemTitles,
    ...itemDescriptions,
  ].join(" ");

  return {
    feedTitle: feed.title ?? null,
    feedDescription: feed.description ?? null,
    itemCount: feed.items?.length ?? 0,
    combinedText,
    itemTitles,
    itemDescriptions,
  };
}
