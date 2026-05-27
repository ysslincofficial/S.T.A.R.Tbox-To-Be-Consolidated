import fs from "fs";
import path from "path";
import { logger } from "./logger";

const DATA_DIR = path.resolve(process.cwd(), "local-data");

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function filePath(collection: string): string {
  ensureDir(DATA_DIR);
  return path.join(DATA_DIR, `${collection}.json`);
}

export function readCollection<T>(collection: string): T[] {
  const fp = filePath(collection);
  if (!fs.existsSync(fp)) return [];
  try {
    const raw = fs.readFileSync(fp, "utf-8");
    return JSON.parse(raw) as T[];
  } catch (err) {
    logger.error({ err, collection }, "Failed to read collection");
    return [];
  }
}

export function writeCollection<T>(collection: string, data: T[]): void {
  const fp = filePath(collection);
  ensureDir(DATA_DIR);
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), "utf-8");
}

export function readSingleton<T>(key: string): T | null {
  const fp = filePath(`__singleton_${key}`);
  if (!fs.existsSync(fp)) return null;
  try {
    const raw = fs.readFileSync(fp, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err) {
    logger.error({ err, key }, "Failed to read singleton");
    return null;
  }
}

export function writeSingleton<T>(key: string, data: T): void {
  const fp = filePath(`__singleton_${key}`);
  ensureDir(DATA_DIR);
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), "utf-8");
}

export function getDataDirStats(): { files: number; totalBytes: number } {
  ensureDir(DATA_DIR);
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith(".json"));
  let totalBytes = 0;
  for (const f of files) {
    try {
      const stat = fs.statSync(path.join(DATA_DIR, f));
      totalBytes += stat.size;
    } catch {
      // ignore
    }
  }
  return { files: files.length, totalBytes };
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
