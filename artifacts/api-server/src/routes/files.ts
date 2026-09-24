import { Router, type IRouter } from "express";
import path from "path";
import { readCollection, writeCollection } from "../lib/storage";
import { runAnalysis } from "../lib/algorithm";
import { getStoredFile, getStoredFilePath, listStoredFiles, saveUploadedFile } from "../lib/file-storage";
import type { BrainstormItem } from "../lib/algorithm/types";

const router: IRouter = Router();

function guessType(mimeType: string, name: string): BrainstormItem["type"] {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.includes("pdf") || name.toLowerCase().endsWith(".pdf")) return "pdf";
  if (mimeType.includes("audio") || /(mp3|wav|ogg|flac|m4a)$/i.test(name)) return "audio";
  if (mimeType.includes("video") || /(mp4|mov|avi|webm|mkv)$/i.test(name)) return "video";
  if (mimeType.includes("json") || mimeType.includes("csv") || mimeType.includes("text") || /(txt|md|csv|json|xml|yaml|yml|ts|tsx|js|jsx|py|sql|sh)$/i.test(name)) return "text";
  if (/(doc|docx|rtf)$/i.test(name)) return "doc";
  return "doc";
}

function decodeBase64Text(contentBase64: string): string | null {
  try {
    const raw = contentBase64.includes(",") ? contentBase64.split(",")[1] : contentBase64;
    const buffer = Buffer.from(raw, "base64");
    return buffer.toString("utf-8");
  } catch {
    return null;
  }
}

function extractTextForAnalysis(name: string, mimeType: string, contentBase64: string): string | null {
  const lower = name.toLowerCase();
  const isTextLike =
    mimeType.startsWith("text/") ||
    mimeType.includes("json") ||
    mimeType.includes("csv") ||
    mimeType.includes("xml") ||
    mimeType.includes("yaml") ||
    /(txt|md|csv|json|xml|yaml|yml|ts|tsx|js|jsx|py|sql|sh)$/i.test(lower);

  if (!isTextLike) return null;

  const decoded = decodeBase64Text(contentBase64);
  if (!decoded) return null;

  return decoded.slice(0, 20000);
}

router.get("/files", (_req, res): void => {
  res.json(listStoredFiles());
});

router.post("/files", (req, res): void => {
  const body = req.body as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const mimeType = typeof body.mimeType === "string" ? body.mimeType : "application/octet-stream";
  const size = typeof body.size === "number" ? body.size : 0;
  const contentBase64 = typeof body.contentBase64 === "string" ? body.contentBase64 : "";

  if (!name) {
    res.status(400).json({ error: "file name is required" });
    return;
  }
  if (!contentBase64) {
    res.status(400).json({ error: "file content is required" });
    return;
  }

  const file = saveUploadedFile({ name, mimeType, size, contentBase64 });
  const analysisText = extractTextForAnalysis(name, mimeType, contentBase64);
  const itemType = guessType(mimeType, name);
  const now = new Date().toISOString();

  const item: BrainstormItem = {
    id: file.id,
    title: name,
    type: itemType,
    content: analysisText,
    filePath: path.join("local-data", "files", file.storageName),
    tags: ["file-upload", itemType, (path.extname(name).replace(/^\./, "") || "file").toLowerCase()],
    notes: `Stored file: ${name} | ${file.size} bytes | ${mimeType}`,
    dimensions: [],
    enrichment: null,
    createdAt: now,
  };

  const items = readCollection<BrainstormItem>("brainstorm");
  const existingIndex = items.findIndex((entry) => entry.id === file.id);
  if (existingIndex >= 0) {
    items[existingIndex] = item;
  } else {
    items.push(item);
  }
  writeCollection("brainstorm", items);

  const analysis = runAnalysis();
  res.status(201).json({ file, item, analysis });
});

router.get("/files/:id", (req, res): void => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const record = getStoredFile(id);
  if (!record) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  const filePath = getStoredFilePath(id);
  if (!filePath) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  res.sendFile(filePath, {
    headers: {
      "Content-Type": record.mimeType || "application/octet-stream",
      "Content-Disposition": `inline; filename="${record.name}"`,
    },
  });
});

router.get("/files/:id/info", (req, res): void => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const record = getStoredFile(id);
  if (!record) {
    res.status(404).json({ error: "File not found" });
    return;
  }

  res.json(record);
});

export default router;
