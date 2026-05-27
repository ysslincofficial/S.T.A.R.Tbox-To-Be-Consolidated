/**
 * Domain authority scoring.
 * Assigns a weight multiplier to a URL based on its domain type.
 * Used to weight dimension scores from highly credible sources higher.
 */

export interface AuthorityProfile {
  score: number;       // 1.0 – 3.0
  type: string;        // e.g. "educational", "government", "nonprofit"
  domain: string;
}

const HIGH_AUTHORITY_DOMAINS: Record<string, { score: number; type: string }> = {
  // Academic / Research
  "arxiv.org":          { score: 2.8, type: "academic" },
  "scholar.google.com": { score: 2.8, type: "academic" },
  "jstor.org":          { score: 2.7, type: "academic" },
  "pubmed.ncbi.nlm.nih.gov": { score: 2.8, type: "academic/medical" },
  "researchgate.net":   { score: 2.5, type: "academic" },
  "ssrn.com":           { score: 2.5, type: "academic" },
  "nature.com":         { score: 2.8, type: "academic/science" },
  "science.org":        { score: 2.8, type: "academic/science" },
  "ncbi.nlm.nih.gov":   { score: 2.7, type: "academic/medical" },

  // Cultural / Arts foundations
  "creative-capital.org":           { score: 2.2, type: "arts-foundation" },
  "artscouncil.org.uk":             { score: 2.3, type: "arts-council" },
  "arts.gov":                       { score: 2.5, type: "government/arts" },
  "nea.gov":                        { score: 2.5, type: "government/arts" },
  "rockefellerfoundation.org":      { score: 2.4, type: "foundation" },
  "fordfoundation.org":             { score: 2.4, type: "foundation" },
  "knightfoundation.org":           { score: 2.3, type: "foundation" },
  "macfound.org":                   { score: 2.3, type: "foundation" },
  "kresge.org":                     { score: 2.3, type: "foundation" },

  // Reference / Encyclopedia
  "en.wikipedia.org":   { score: 2.0, type: "reference/encyclopedia" },
  "britannica.com":     { score: 2.2, type: "reference/encyclopedia" },

  // News / Journalism
  "nytimes.com":        { score: 2.0, type: "news/journalism" },
  "theguardian.com":    { score: 2.0, type: "news/journalism" },
  "washingtonpost.com": { score: 2.0, type: "news/journalism" },
  "bbc.com":            { score: 2.0, type: "news/journalism" },
  "bbc.co.uk":          { score: 2.0, type: "news/journalism" },
  "reuters.com":        { score: 2.1, type: "news/journalism" },
  "apnews.com":         { score: 2.1, type: "news/journalism" },
  "propublica.org":     { score: 2.2, type: "news/investigative" },

  // Open knowledge
  "github.com":         { score: 1.8, type: "code/open-source" },
  "data.gov":           { score: 2.5, type: "government/data" },
  "census.gov":         { score: 2.5, type: "government/data" },
  "cdc.gov":            { score: 2.5, type: "government/health" },
  "who.int":            { score: 2.5, type: "international/health" },
  "un.org":             { score: 2.4, type: "international/policy" },
  "worldbank.org":      { score: 2.4, type: "international/finance" },
};

const TLD_AUTHORITY: Record<string, { score: number; type: string }> = {
  ".edu":    { score: 2.5, type: "educational" },
  ".gov":    { score: 2.5, type: "government" },
  ".mil":    { score: 2.0, type: "military" },
  ".ac.uk":  { score: 2.4, type: "educational/uk" },
  ".ac.":    { score: 2.2, type: "educational" },
  ".org":    { score: 1.5, type: "nonprofit/organization" },
  ".int":    { score: 2.0, type: "international" },
};

export function getAuthorityProfile(url: string): AuthorityProfile {
  let domain = "unknown";
  try {
    const u = new URL(url);
    domain = u.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return { score: 1.0, type: "unknown", domain };
  }

  // Check exact domain match first
  const exactMatch = HIGH_AUTHORITY_DOMAINS[domain];
  if (exactMatch) {
    return { score: exactMatch.score, type: exactMatch.type, domain };
  }

  // Check TLD patterns
  for (const [tld, profile] of Object.entries(TLD_AUTHORITY)) {
    if (domain.endsWith(tld)) {
      return { score: profile.score, type: profile.type, domain };
    }
  }

  // Default: .com, .net, .io, etc. = 1.0
  return { score: 1.0, type: "commercial/general", domain };
}
