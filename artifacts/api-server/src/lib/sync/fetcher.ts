import { logger } from "../logger";

const FETCH_TIMEOUT_MS = 12000;
const MAX_RESPONSE_BYTES = 500_000;

export interface FetchResult {
  ok: boolean;
  status: number;
  contentType: string;
  body: string;
  error?: string;
}

export async function fetchUrl(url: string): Promise<FetchResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AnalysisPlatform/1.0)",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    const contentType = response.headers.get("content-type") ?? "";

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        contentType,
        body: "",
        error: `HTTP ${response.status} ${response.statusText}`,
      };
    }

    const reader = response.body?.getReader();
    if (!reader) {
      return { ok: false, status: response.status, contentType, body: "", error: "No body" };
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      totalBytes += value.length;
      if (totalBytes >= MAX_RESPONSE_BYTES) {
        reader.cancel();
        break;
      }
    }

    const body = new TextDecoder().decode(
      chunks.reduce((acc, chunk) => {
        const merged = new Uint8Array(acc.length + chunk.length);
        merged.set(acc);
        merged.set(chunk, acc.length);
        return merged;
      }, new Uint8Array(0)),
    );

    return { ok: true, status: response.status, contentType, body };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn({ url, error: msg }, "Fetch failed");
    return { ok: false, status: 0, contentType: "", body: "", error: msg };
  } finally {
    clearTimeout(timer);
  }
}
