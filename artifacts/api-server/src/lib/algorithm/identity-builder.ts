import type { BrainstormItem, Identity, Integration } from "./types";
import { generateId } from "../storage";

const SECTOR_SIGNALS: Record<string, string[]> = {
  arts: [
    "art", "arts", "gallery", "exhibition", "visual", "museum", "paint", "sculpture",
    "drawing", "illustration", "printmaking", "installation", "studio",
  ],
  music: [
    "music", "band", "song", "album", "concert", "musician", "recording", "audio",
    "sound", "producer", "composer", "instrument", "performance", "beat", "track",
  ],
  nonprofit: [
    "nonprofit", "ngo", "charity", "501c3", "mission", "social impact", "volunteer",
    "advocacy", "grant", "foundation", "community organization", "welfare",
  ],
  technology: [
    "tech", "software", "app", "digital", "platform", "startup", "code", "programming",
    "developer", "engineering", "data", "api", "saas", "product",
  ],
  education: [
    "school", "education", "learning", "curriculum", "student", "teacher", "academic",
    "university", "college", "training", "workshop", "literacy", "knowledge",
  ],
  media: [
    "media", "journalism", "news", "publishing", "editorial", "broadcast", "podcast",
    "blog", "newsletter", "magazine", "content", "documentary", "reporting",
  ],
  healthcare: [
    "health", "medical", "wellness", "clinic", "patient", "therapy", "mental health",
    "hospital", "care", "medicine", "healing", "wellbeing",
  ],
  community: [
    "community", "neighborhood", "local", "civic", "residents", "grassroots",
    "coalition", "block", "district", "mutual aid", "solidarity",
  ],
  creative: [
    "creative", "design", "photography", "film", "video", "animation", "fashion",
    "craft", "maker", "production", "narrative", "storytelling",
  ],
  government: [
    "government", "policy", "public sector", "municipal", "civic", "city council",
    "county", "state agency", "legislation", "administration",
  ],
};

const ROLE_BY_SECTOR: Record<string, string> = {
  arts: "Arts Practitioner",
  music: "Music Professional",
  nonprofit: "Nonprofit Leader",
  technology: "Technology Professional",
  education: "Education Professional",
  media: "Media Professional",
  healthcare: "Healthcare Professional",
  community: "Community Organizer",
  creative: "Creative Director",
  government: "Public Sector Professional",
};

const REGION_SIGNALS: [string, string][] = [
  ["new york", "New York, USA"],
  ["brooklyn", "New York, USA"],
  ["los angeles", "Los Angeles, USA"],
  ["chicago", "Chicago, USA"],
  ["houston", "Houston, USA"],
  ["san francisco", "San Francisco, USA"],
  ["boston", "Boston, USA"],
  ["washington", "Washington DC, USA"],
  ["atlanta", "Atlanta, USA"],
  ["miami", "Miami, USA"],
  ["seattle", "Seattle, USA"],
  ["denver", "Denver, USA"],
  ["detroit", "Detroit, USA"],
  ["philadelphia", "Philadelphia, USA"],
  ["london", "London, UK"],
  ["paris", "Paris, France"],
  ["toronto", "Toronto, Canada"],
  ["montreal", "Montreal, Canada"],
  ["sydney", "Sydney, Australia"],
  ["africa", "Africa"],
  ["west africa", "West Africa"],
  ["east africa", "East Africa"],
  ["latin america", "Latin America"],
  ["south america", "South America"],
  ["north america", "North America"],
  ["caribbean", "Caribbean"],
  ["middle east", "Middle East"],
  ["southeast asia", "Southeast Asia"],
  ["south asia", "South Asia"],
  ["east asia", "East Asia"],
  ["europe", "Europe"],
  ["global", "Global"],
];

const GOAL_INDICATORS = [
  "build", "create", "develop", "launch", "grow", "expand", "establish",
  "increase", "improve", "connect", "fund", "support", "transform",
  "advance", "promote", "strengthen", "produce", "design", "organize",
];

function extractAllText(brainstorm: BrainstormItem[], integrations: Integration[]): string[] {
  const texts: string[] = [];
  for (const b of brainstorm) {
    texts.push(b.title);
    if (b.content) texts.push(b.content);
    if (b.notes) texts.push(b.notes);
    texts.push(...b.tags);
    texts.push(...b.dimensions);
  }
  for (const i of integrations) {
    texts.push(i.name);
    if (i.notes) texts.push(i.notes);
    texts.push(...(i.tags ?? []));
  }
  return texts;
}

function inferSector(texts: string[]): string | null {
  const combined = texts.join(" ").toLowerCase();
  const scores: Record<string, number> = {};
  for (const [sector, signals] of Object.entries(SECTOR_SIGNALS)) {
    let score = 0;
    for (const signal of signals) {
      const regex = new RegExp(signal, "gi");
      const matches = combined.match(regex);
      if (matches) score += matches.length;
    }
    if (score > 0) scores[sector] = score;
  }
  if (Object.keys(scores).length === 0) return null;
  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
}

function inferRegion(texts: string[]): string | null {
  const combined = texts.join(" ").toLowerCase();
  for (const [signal, region] of REGION_SIGNALS) {
    if (combined.includes(signal)) return region;
  }
  return null;
}

function extractGoals(texts: string[]): string[] {
  const goals: string[] = [];
  for (const text of texts) {
    const lower = text.toLowerCase();
    const words = lower.split(/\s+/);
    for (let i = 0; i < words.length - 1; i++) {
      if (GOAL_INDICATORS.includes(words[i])) {
        const phrase = words.slice(i, Math.min(i + 5, words.length)).join(" ");
        if (phrase.length > 4 && !goals.includes(phrase)) {
          goals.push(phrase);
        }
      }
    }
  }
  return goals.slice(0, 6);
}

function extractThemes(
  brainstorm: BrainstormItem[],
  integrations: Integration[],
): string[] {
  const tagFreq: Record<string, number> = {};
  for (const b of brainstorm) {
    for (const tag of b.tags) {
      const t = tag.toLowerCase().trim();
      tagFreq[t] = (tagFreq[t] ?? 0) + 1;
    }
    for (const d of b.dimensions) {
      tagFreq[d] = (tagFreq[d] ?? 0) + 1;
    }
  }
  for (const i of integrations) {
    for (const tag of i.tags ?? []) {
      const t = tag.toLowerCase().trim();
      tagFreq[t] = (tagFreq[t] ?? 0) + 1;
    }
  }
  return Object.entries(tagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag]) => tag);
}

export function buildIdentityFromContent(
  brainstorm: BrainstormItem[],
  integrations: Integration[],
  existingId?: string,
  existingCreatedAt?: string,
): Identity {
  const texts = extractAllText(brainstorm, integrations);
  const sector = inferSector(texts);
  const region = inferRegion(texts);
  const goals = extractGoals([
    ...brainstorm.map((b) => b.title + " " + (b.content ?? "")),
    ...integrations.map((i) => i.name),
  ]);
  const interests = extractThemes(brainstorm, integrations);
  const role = sector ? (ROLE_BY_SECTOR[sector] ?? null) : null;
  const now = new Date().toISOString();

  const inputCount = brainstorm.length + integrations.length;
  const name =
    inputCount === 0
      ? "No inputs yet — add brainstorm items or integrations"
      : sector
      ? `${sector.charAt(0).toUpperCase() + sector.slice(1)}-focused Project Profile`
      : "Emerging Project Profile";

  const strengths: string[] = [];
  if (brainstorm.length > 0) {
    const types = [...new Set(brainstorm.map((b) => b.type))];
    if (types.includes("image") || types.includes("video"))
      strengths.push("visual storytelling");
    if (types.includes("audio") || types.includes("pdf"))
      strengths.push("media production");
    if (types.includes("doc") || types.includes("text") || types.includes("note"))
      strengths.push("written communication");
    if (integrations.length > 0) strengths.push("external data integration");
  }

  return {
    id: existingId ?? generateId(),
    name,
    role,
    sector,
    region,
    goals,
    strengths,
    interests,
    createdAt: existingCreatedAt ?? now,
    updatedAt: now,
  };
}
