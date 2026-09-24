import fs from "fs";
import path from "path";

const DATA_DIR = path.resolve(process.cwd(), "local-data");
const FILES_DIR = path.join(DATA_DIR, "files");
const FILES_INDEX_FILE = path.join(DATA_DIR, "files-index.json");

export interface StoredFileRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  extension: string;
  storageName: string;
  createdAt: string;
}

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILES_DIR)) fs.mkdirSync(FILES_DIR, { recursive: true });
}

function readIndex(): Record<string, StoredFileRecord> {
  ensureDir();
  if (!fs.existsSync(FILES_INDEX_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(FILES_INDEX_FILE, "utf-8")) as Record<string, StoredFileRecord>;
  } catch {
    return {};
  }
}

function writeIndex(index: Record<string, StoredFileRecord>): void {
  ensureDir();
  fs.writeFileSync(FILES_INDEX_FILE, JSON.stringify(index, null, 2), "utf-8");
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/<>:"|?*]+/g, "_").trim() || "file";
}

export function saveUploadedFile(input: {
  id?: string;
  name: string;
  mimeType: string;
  size: number;
  contentBase64: string;
}): StoredFileRecord {
  ensureDir();
  const id = input.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const extension = path.extname(input.name || "").toLowerCase();
  const safeName = sanitizeFileName(input.name || "file");
  const storageName = `${id}${extension || ""}`;
  const filePath = path.join(FILES_DIR, storageName);

  const base64 = input.contentBase64.includes(",")
    ? input.contentBase64.split(",")[1]
    : input.contentBase64;
  const buffer = Buffer.from(base64, "base64");

  fs.writeFileSync(filePath, buffer);

  const record: StoredFileRecord = {
    id,
    name: safeName,
    mimeType: input.mimeType || "application/octet-stream",
    size: input.size || buffer.length,
    extension,
    storageName,
    createdAt: new Date().toISOString(),
  };

  const index = readIndex();
  index[id] = record;
  writeIndex(index);

  return record;
}

export function listStoredFiles(): StoredFileRecord[] {
  return Object.values(readIndex()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function getStoredFile(id: string): StoredFileRecord | null {
  const record = readIndex()[id];
  if (!record) return null;

  const filePath = path.join(FILES_DIR, record.storageName);
  if (!fs.existsSync(filePath)) return null;
  return record;
}

export function getStoredFilePath(id: string): string | null {
  const record = getStoredFile(id);
  if (!record) return null;
  return path.join(FILES_DIR, record.storageName);
}
