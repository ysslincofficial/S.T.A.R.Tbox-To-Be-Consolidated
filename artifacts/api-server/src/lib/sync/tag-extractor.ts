const STOP_WORDS = new Set([
  "a","about","above","after","again","against","all","am","an","and","any","are",
  "aren't","as","at","be","because","been","before","being","below","between",
  "both","but","by","can't","cannot","could","couldn't","did","didn't","do","does",
  "doesn't","doing","don't","down","during","each","few","for","from","further",
  "get","gets","got","had","hadn't","has","hasn't","have","haven't","having","he",
  "he'd","he'll","he's","her","here","here's","hers","herself","him","himself",
  "his","how","how's","i","i'd","i'll","i'm","i've","if","in","into","is","isn't",
  "it","it's","its","itself","let's","me","more","most","mustn't","my","myself",
  "no","nor","not","of","off","on","once","only","or","other","ought","our","ours",
  "ourselves","out","over","own","same","shan't","she","she'd","she'll","she's",
  "should","shouldn't","so","some","such","than","that","that's","the","their",
  "theirs","them","themselves","then","there","there's","these","they","they'd",
  "they'll","they're","they've","this","those","through","to","too","under","until",
  "up","very","was","wasn't","we","we'd","we'll","we're","we've","were","weren't",
  "what","what's","when","when's","where","where's","which","while","who","who's",
  "whom","why","why's","will","with","won't","would","wouldn't","you","you'd",
  "you'll","you're","you've","your","yours","yourself","yourselves",
  "also","just","like","new","one","two","three","use","used","using","may","can",
  "will","well","now","even","back","still","way","make","made","take","said",
  "us","we","they","has","had","have","been","being","am","is","are","was","were",
]);

// Terms that appear on many websites but have no topical meaning
const UI_NOISE_WORDS = new Set([
  "menu","close","open","toggle","click","button","link","icon","logo","search",
  "loading","submit","cancel","required","field","rotator","slider","carousel",
  "modal","popup","overlay","sidebar","navigation","breadcrumb","pagination",
  "next","prev","previous","skip","home","help","login","signup","subscribe",
  "newsletter","cookie","privacy","terms","share","print","download","play",
  "pause","stop","mute","volume","fullscreen","zoom","expand","collapse","show",
  "hide","sort","filter","reset","clear","apply","enter","exit","follow","contact",
  "swipe","scroll","tap","image","photo","video","audio","alt","src","href",
  "true","false","null","undefined","nan","string","number","object","array",
]);

const MIN_WORD_LENGTH = 4;
const MAX_TAG_WORD_LENGTH = 35;
const MAX_TAGS = 20;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ") // remove URLs
    .replace(/\d+/g, " ")            // remove standalone numbers
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= MIN_WORD_LENGTH &&
        w.length <= MAX_TAG_WORD_LENGTH &&
        !STOP_WORDS.has(w) &&
        !UI_NOISE_WORDS.has(w),
    );
}

function extractBigrams(tokens: string[]): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    const a = tokens[i];
    const b = tokens[i + 1];
    if (!STOP_WORDS.has(a) && !STOP_WORDS.has(b) && !UI_NOISE_WORDS.has(a) && !UI_NOISE_WORDS.has(b)) {
      bigrams.push(`${a} ${b}`);
    }
  }
  return bigrams;
}

function countFrequency(items: string[]): Map<string, number> {
  const freq = new Map<string, number>();
  for (const item of items) {
    freq.set(item, (freq.get(item) ?? 0) + 1);
  }
  return freq;
}

export function extractTags(text: string, maxTags = MAX_TAGS): string[] {
  if (!text || text.trim().length === 0) return [];

  const tokens = tokenize(text);
  const bigrams = extractBigrams(tokens);

  const wordFreq = countFrequency(tokens);
  const bigramFreq = countFrequency(bigrams);

  const scored: [string, number][] = [];

  // Bigrams with ≥2 appearances get 2.5x weight
  for (const [bigram, freq] of bigramFreq.entries()) {
    // Skip bigrams made of the same word repeated ("million million")
    const [w1, w2] = bigram.split(" ");
    if (w1 === w2) continue;
    if (freq >= 2) {
      scored.push([bigram, freq * 2.5]);
    }
  }

  // Single words with ≥2 appearances and ≥5 chars
  for (const [word, freq] of wordFreq.entries()) {
    if (freq >= 2 && word.length >= 5) {
      scored.push([word, freq]);
    }
  }

  // Deduplicate — prefer the bigram when a single-word component already appears
  const bigramTerms = new Set(scored.filter(([t]) => t.includes(" ")).map(([t]) => t));
  const filtered = scored.filter(([term]) => {
    if (!term.includes(" ")) {
      return !Array.from(bigramTerms).some((b) => b.split(" ").includes(term));
    }
    return true;
  });

  return filtered
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxTags)
    .map(([term]) => term);
}

export function extractTopics(text: string): string[] {
  const lower = text.toLowerCase();
  const topics: string[] = [];

  const topicSignals: [string, string[]][] = [
    ["arts & culture", ["art", "gallery", "museum", "exhibition", "culture", "cultural", "arts organization"]],
    ["music", ["music", "musician", "concert", "album", "band", "recording", "song", "performance", "festival"]],
    ["community", ["community", "neighborhood", "local", "civic", "residents", "grassroots", "outreach", "engagement"]],
    ["business", ["business", "revenue", "profit", "market", "startup", "commercial", "brand", "enterprise", "venture"]],
    ["education", ["education", "learning", "school", "curriculum", "student", "training", "workshop", "program"]],
    ["technology", ["technology", "tech", "software", "digital", "platform", "data", "api", "developer", "code"]],
    ["nonprofit", ["nonprofit", "charity", "foundation", "grant", "mission", "501c3", "philanthropic", "donor"]],
    ["health & wellness", ["health", "wellness", "mental health", "medical", "care", "wellbeing", "healing", "therapeutic"]],
    ["environment", ["environment", "sustainability", "climate", "ecology", "green", "nature", "conservation"]],
    ["policy & civic", ["policy", "government", "legislation", "public", "civic", "regulation", "advocacy"]],
    ["media & journalism", ["media", "journalism", "news", "publishing", "broadcast", "podcast", "editorial"]],
    ["design & creative", ["design", "visual", "typography", "branding", "aesthetic", "creative", "illustration"]],
    ["real estate", ["real estate", "housing", "property", "development", "urban planning", "zoning"]],
    ["food & beverage", ["food", "restaurant", "culinary", "beverage", "hospitality", "dining", "cuisine"]],
    ["social justice", ["justice", "equity", "inclusion", "diversity", "advocacy", "rights", "liberation"]],
    ["finance", ["finance", "investment", "funding", "capital", "budget", "economic", "investor", "portfolio"]],
    ["sports & recreation", ["sports", "athletics", "fitness", "recreation", "game", "tournament", "league"]],
    ["fashion", ["fashion", "apparel", "clothing", "style", "textile", "designer", "couture"]],
    ["film & video", ["film", "video", "cinema", "documentary", "production", "director", "screenplay"]],
    ["photography", ["photography", "photographer", "photo", "portrait", "lens", "exposure", "visual"]],
  ];

  for (const [topic, signals] of topicSignals) {
    if (signals.some((s) => lower.includes(s))) {
      topics.push(topic);
    }
  }

  return topics.slice(0, 6);
}
