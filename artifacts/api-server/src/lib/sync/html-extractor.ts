import * as cheerio from "cheerio";

export interface HtmlExtractResult {
  title: string | null;
  description: string | null;
  bodyText: string;
  keywords: string[];
  ogTitle: string | null;
  ogDescription: string | null;
}

// UI noise — words that appear often on web pages but carry no semantic value
const UI_NOISE = new Set([
  "menu", "close", "open", "toggle", "click", "button", "link", "icon", "logo",
  "search", "loading", "submit", "cancel", "required", "field", "rotator", "slider",
  "carousel", "modal", "popup", "overlay", "sidebar", "navigation", "nav", "breadcrumb",
  "pagination", "next", "prev", "previous", "skip", "back", "home", "help", "login",
  "signup", "subscribe", "newsletter", "cookie", "privacy", "terms", "share", "print",
  "download", "read more", "learn more", "click here", "tap here", "swipe", "scroll",
  "play", "pause", "stop", "mute", "volume", "fullscreen", "zoom", "expand", "collapse",
  "show", "hide", "sort", "filter", "reset", "clear", "apply", "ok", "yes", "no",
  "enter", "exit", "close window", "go to", "follow us", "contact us", "about us",
  "sign in", "log in", "sign up", "get started", "buy now", "shop now", "order now",
]);

export function extractFromHtml(html: string, _url: string): HtmlExtractResult {
  const $ = cheerio.load(html);

  // Aggressively remove noise elements before extracting any text
  $(
    "script, style, noscript, nav, footer, header, aside, " +
    ".ad, .advertisement, .cookie-banner, .cookie-notice, .cookie-consent, " +
    ".newsletter, .subscribe, .popup, .modal, .overlay, " +
    ".sidebar, .widget, form, [role='banner'], [role='navigation'], " +
    "[role='complementary'], [aria-hidden='true'], " +
    ".menu, .nav, .header, .footer, .social, .share, .comment",
  ).remove();

  const title = $("title").first().text().trim() || null;
  const description =
    $('meta[name="description"]').attr("content")?.trim() ||
    $('meta[property="og:description"]').attr("content")?.trim() ||
    null;
  const ogTitle = $('meta[property="og:title"]').attr("content")?.trim() || null;
  const ogDescription =
    $('meta[property="og:description"]').attr("content")?.trim() || null;

  const metaKeywords =
    $('meta[name="keywords"]').attr("content")?.trim() || "";

  // Extract only body text from content-focused selectors, falling back to body
  const contentEl = $("main, article, [role='main'], .content, .post, .entry, #content, body");
  const bodyText = contentEl
    .first()
    .text()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 6000);

  // Extract headings for keyword hints — filter noise, limit length
  const headingKeywords: string[] = [];
  $("h1, h2, h3").each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (
      text.length >= 5 &&
      text.length <= 80 &&
      !UI_NOISE.has(text.toLowerCase())
    ) {
      headingKeywords.push(text);
    }
  });

  // Prefer meta keywords; fall back to heading-derived ones
  const rawKeywords = metaKeywords
    ? metaKeywords.split(",").map((k) => k.trim()).filter((k) => k.length >= 3)
    : headingKeywords.slice(0, 8);

  // Strip any keyword that is pure UI noise
  const keywords = rawKeywords.filter(
    (k) => !UI_NOISE.has(k.toLowerCase()),
  );

  return { title, description, bodyText, keywords, ogTitle, ogDescription };
}
