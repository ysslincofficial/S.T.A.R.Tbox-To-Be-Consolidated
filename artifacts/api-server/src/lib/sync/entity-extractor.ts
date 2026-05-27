/**
 * Lightweight named entity extraction.
 * No ML — uses pattern matching and curated lists to extract:
 *   - People names (capitalized two-word sequences not in common stop list)
 *   - Organizations (known org suffixes or all-caps acronyms)
 *   - Places (city/country/state names from a compact list)
 *   - Hashtags and @mentions
 *   - URLs embedded in text
 */

export interface ExtractedEntities {
  people: string[];
  organizations: string[];
  places: string[];
  hashtags: string[];
  mentions: string[];
  urls: string[];
}

const EMPTY_ENTITIES: ExtractedEntities = {
  people: [],
  organizations: [],
  places: [],
  hashtags: [],
  mentions: [],
  urls: [],
};

// Words that look capitalized but aren't names
const NOT_NAMES = new Set([
  "the", "a", "an", "and", "but", "or", "for", "nor", "so", "yet",
  "in", "on", "at", "to", "by", "of", "up", "as", "if", "is", "it",
  "be", "do", "go", "he", "me", "my", "no", "oh", "ok", "we",
  "i", "you", "his", "her", "its", "our", "they", "them", "their",
  "this", "that", "these", "those", "which", "who", "what", "when",
  "where", "why", "how", "all", "each", "every", "both", "few", "more",
  "most", "other", "some", "such", "than", "too", "very", "just", "also",
  "new", "old", "big", "small", "good", "great", "local", "national",
  "international", "global", "american", "united", "north", "south",
  "east", "west", "first", "second", "third", "last", "next",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "january", "february", "march", "april", "may", "june", "july",
  "august", "september", "october", "november", "december",
]);

// Organization indicator suffixes
const ORG_SUFFIXES = [
  "inc", "llc", "ltd", "corp", "co", "foundation", "institute",
  "organization", "association", "society", "council", "alliance",
  "coalition", "network", "group", "collective", "center", "centre",
  "fund", "trust", "lab", "labs", "studio", "studios", "agency",
  "academy", "university", "college", "school", "museum", "gallery",
  "theater", "theatre", "festival", "project", "initiative", "program",
  "committee", "commission", "bureau", "department", "office", "ministry",
];

// Compact but meaningful set of places (major cities, countries, US states)
const KNOWN_PLACES = new Set([
  // US Cities
  "new york", "los angeles", "chicago", "houston", "phoenix", "philadelphia",
  "san antonio", "san diego", "dallas", "san jose", "austin", "jacksonville",
  "fort worth", "columbus", "san francisco", "charlotte", "indianapolis",
  "seattle", "denver", "washington", "nashville", "oklahoma city", "las vegas",
  "louisville", "portland", "memphis", "boston", "baltimore", "milwaukee",
  "albuquerque", "tucson", "fresno", "sacramento", "mesa", "atlanta",
  "omaha", "colorado springs", "raleigh", "miami", "cleveland", "tulsa",
  "minneapolis", "new orleans", "detroit", "pittsburgh", "orlando",
  // Global cities
  "london", "paris", "berlin", "tokyo", "beijing", "shanghai", "mumbai",
  "delhi", "dubai", "singapore", "sydney", "toronto", "montreal", "vancouver",
  "mexico city", "sao paulo", "buenos aires", "cape town", "nairobi",
  "lagos", "cairo", "istanbul", "moscow", "amsterdam", "madrid", "barcelona",
  "rome", "milan", "vienna", "zurich", "brussels", "stockholm", "oslo",
  "copenhagen", "helsinki", "warsaw", "prague", "budapest",
  // Countries
  "united states", "canada", "mexico", "brazil", "argentina", "colombia",
  "uk", "england", "scotland", "wales", "ireland", "france", "germany",
  "italy", "spain", "portugal", "netherlands", "belgium", "switzerland",
  "sweden", "norway", "denmark", "finland", "poland", "ukraine", "russia",
  "china", "japan", "south korea", "india", "indonesia", "australia",
  "new zealand", "south africa", "nigeria", "kenya", "ghana", "egypt",
  "israel", "saudi arabia", "uae", "turkey", "pakistan", "bangladesh",
  // US States
  "alabama", "alaska", "arizona", "arkansas", "california", "colorado",
  "connecticut", "delaware", "florida", "georgia", "hawaii", "idaho",
  "illinois", "indiana", "iowa", "kansas", "kentucky", "louisiana",
  "maine", "maryland", "massachusetts", "michigan", "minnesota",
  "mississippi", "missouri", "montana", "nebraska", "nevada",
  "new hampshire", "new jersey", "new mexico", "north carolina",
  "north dakota", "ohio", "oklahoma", "oregon", "pennsylvania",
  "rhode island", "south carolina", "south dakota", "tennessee",
  "texas", "utah", "vermont", "virginia", "west virginia", "wisconsin", "wyoming",
  // Regions
  "midwest", "northeast", "southeast", "southwest", "pacific northwest",
  "new england", "mid-atlantic", "great plains", "appalachia",
  "latin america", "caribbean", "sub-saharan africa", "middle east",
  "southeast asia", "east asia", "south asia", "central asia",
  "western europe", "eastern europe", "northern europe", "scandinavia",
]);

export function extractEntities(text: string): ExtractedEntities {
  if (!text || text.trim().length === 0) return EMPTY_ENTITIES;

  const lines = text.split(/\n/);
  const fullText = text;

  // Hashtags
  const hashtags = [...new Set(
    [...fullText.matchAll(/#([a-zA-Z][a-zA-Z0-9_]{1,30})/g)]
      .map((m) => m[1].toLowerCase()),
  )].slice(0, 20);

  // @mentions
  const mentions = [...new Set(
    [...fullText.matchAll(/@([a-zA-Z][a-zA-Z0-9_]{1,30})/g)]
      .map((m) => m[1].toLowerCase()),
  )].slice(0, 20);

  // URLs
  const urls = [...new Set(
    [...fullText.matchAll(/https?:\/\/[^\s<>"']+/g)]
      .map((m) => m[0].replace(/[.,;:)]+$/, "")),
  )].slice(0, 10);

  // Places — scan for known places (2-pass: multi-word first, then single)
  const lowerText = fullText.toLowerCase();
  const places: string[] = [];
  for (const place of KNOWN_PLACES) {
    if (lowerText.includes(place)) {
      places.push(place);
    }
  }

  // People — look for "Firstname Lastname" patterns (both capitalized, not in stop list)
  const peopleRaw = new Set<string>();
  for (const line of lines) {
    const matches = line.matchAll(/\b([A-Z][a-z]{1,20})\s+([A-Z][a-z]{1,20})\b/g);
    for (const m of matches) {
      const first = m[1].toLowerCase();
      const last = m[2].toLowerCase();
      if (!NOT_NAMES.has(first) && !NOT_NAMES.has(last)) {
        peopleRaw.add(`${m[1]} ${m[2]}`);
      }
    }
  }

  // Organizations — look for sequences ending with org-indicator words,
  // or all-caps acronyms of 2-5 letters (NASA, YMCA, etc.)
  const orgsRaw = new Set<string>();
  for (const line of lines) {
    // Acronyms
    for (const m of line.matchAll(/\b([A-Z]{2,5})\b/g)) {
      const acro = m[1];
      // Skip dimension abbreviations and very generic terms
      if (!["THE", "AND", "FOR", "BUT", "NOT", "USA", "NYC", "LA", "UK", "US", "EU"].includes(acro)) {
        orgsRaw.add(acro);
      }
    }

    // "Foo Bar Foundation/Inc/etc"
    for (const suffix of ORG_SUFFIXES) {
      const pattern = new RegExp(`([A-Z][\\w\\s]{2,40})\\s+${suffix}\\b`, "gi");
      for (const m of line.matchAll(pattern)) {
        const name = (m[1].trim() + " " + suffix).trim();
        if (name.length > 4 && name.length < 60) {
          orgsRaw.add(name);
        }
      }
    }
  }

  return {
    people: [...peopleRaw].slice(0, 15),
    organizations: [...orgsRaw].slice(0, 15),
    places: places.slice(0, 15),
    hashtags,
    mentions,
    urls,
  };
}

export function mergeEntities(a: ExtractedEntities, b: ExtractedEntities): ExtractedEntities {
  return {
    people: [...new Set([...a.people, ...b.people])].slice(0, 20),
    organizations: [...new Set([...a.organizations, ...b.organizations])].slice(0, 20),
    places: [...new Set([...a.places, ...b.places])].slice(0, 20),
    hashtags: [...new Set([...a.hashtags, ...b.hashtags])].slice(0, 30),
    mentions: [...new Set([...a.mentions, ...b.mentions])].slice(0, 30),
    urls: [...new Set([...a.urls, ...b.urls])].slice(0, 20),
  };
}
