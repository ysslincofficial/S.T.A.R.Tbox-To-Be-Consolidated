/**
 * Startup re-indexer
 *
 * Reads all existing collection items from disk and ensures they are
 * represented in the search index. Items already indexed are skipped
 * (the index already has their entry). Runs once at server startup.
 */

import { readCollection } from "../storage";
import { indexItem } from "./index";
import type {
  BrainstormItem,
  Integration,
} from "../algorithm/types";

interface AnyRecord {
  id: string;
  createdAt: string;
  [key: string]: unknown;
}

function textOf(...parts: (string | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export async function reindexAll(log?: {
  info: (obj: Record<string, unknown>, msg: string) => void;
}): Promise<{ indexed: number; collections: Record<string, number> }> {
  const report: Record<string, number> = {};
  let total = 0;

  // ------------------------------------------------------------------
  // Brainstorm items
  // ------------------------------------------------------------------
  try {
    const items = readCollection<BrainstormItem>("brainstorm");
    for (const item of items) {
      const fullText = textOf(
        item.title,
        item.content,
        item.notes,
        item.tags?.join(" "),
        item.dimensions?.join(" "),
        item.enrichment?.extractedTags?.join(" "),
        item.enrichment?.entities?.places?.join(" "),
        item.enrichment?.entities?.organizations?.join(" "),
        item.enrichment?.entities?.people?.join(" "),
      );
      indexItem(item.id, "brainstorm", item.title, fullText, item.type ?? "note", item.createdAt);
      total++;
    }
    report["brainstorm"] = items.length;
  } catch {
    report["brainstorm"] = 0;
  }

  // ------------------------------------------------------------------
  // Integrations
  // ------------------------------------------------------------------
  try {
    const items = readCollection<Integration>("integrations");
    for (const item of items) {
      const fullText = textOf(
        item.name,
        item.url,
        item.notes,
        item.tags?.join(" "),
        item.enrichment?.categories?.join(" "),
        item.enrichment?.entities?.places?.join(" "),
        item.enrichment?.entities?.organizations?.join(" "),
        item.enrichment?.entities?.people?.join(" "),
        item.enrichment?.specialty,
      );
      indexItem(item.id, "integrations", item.name, fullText, item.type, item.createdAt);
      total++;
    }
    report["integrations"] = items.length;
  } catch {
    report["integrations"] = 0;
  }

  // ------------------------------------------------------------------
  // Cultural frameworks (generic records)
  // ------------------------------------------------------------------
  try {
    const items = readCollection<AnyRecord>("cultural-frameworks");
    for (const item of items) {
      const title = String(item["name"] ?? item["title"] ?? item.id);
      const fullText = textOf(
        title,
        String(item["description"] ?? ""),
        String(item["type"] ?? ""),
        ((item["dimensions"] as string[] | undefined) ?? []).join(" "),
        ((item["tags"] as string[] | undefined) ?? []).join(" "),
      );
      indexItem(item.id, "cultural-frameworks", title, fullText, String(item["type"] ?? "framework"), item.createdAt);
      total++;
    }
    report["cultural-frameworks"] = items.length;
  } catch {
    report["cultural-frameworks"] = 0;
  }

  // ------------------------------------------------------------------
  // Ecosystem entities
  // ------------------------------------------------------------------
  try {
    const items = readCollection<AnyRecord>("ecosystem");
    for (const item of items) {
      const title = String(item["name"] ?? item["title"] ?? item.id);
      const fullText = textOf(
        title,
        String(item["description"] ?? ""),
        String(item["category"] ?? ""),
        String(item["region"] ?? ""),
        ((item["tags"] as string[] | undefined) ?? []).join(" "),
      );
      indexItem(item.id, "ecosystem", title, fullText, String(item["type"] ?? "entity"), item.createdAt);
      total++;
    }
    report["ecosystem"] = items.length;
  } catch {
    report["ecosystem"] = 0;
  }

  // ------------------------------------------------------------------
  // Recommendations
  // ------------------------------------------------------------------
  try {
    const items = readCollection<AnyRecord>("recommendations");
    for (const item of items) {
      const title = String(item["title"] ?? item.id);
      const fullText = textOf(
        title,
        String(item["rationale"] ?? ""),
        String(item["category"] ?? ""),
        ((item["tags"] as string[] | undefined) ?? []).join(" "),
      );
      indexItem(item.id, "recommendations", title, fullText, String(item["type"] ?? "recommendation"), item.createdAt);
      total++;
    }
    report["recommendations"] = items.length;
  } catch {
    report["recommendations"] = 0;
  }

  log?.info({ total, collections: report }, "Startup re-index complete");
  return { indexed: total, collections: report };
}
