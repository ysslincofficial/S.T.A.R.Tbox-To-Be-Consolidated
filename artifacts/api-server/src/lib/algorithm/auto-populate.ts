import { readCollection, readSingleton, writeCollection } from "../storage";
import { generateId } from "../storage";
import type {
  AlgorithmInputs,
  CulturalFramework,
  DimensionScore,
  EcosystemResource,
  Identity,
} from "./types";

const SECTOR_FRAMEWORK_SEEDS: Record<string, CulturalFramework[]> = {
  arts: [
    {
      id: "",
      name: "Contemporary Arts Ecosystem",
      type: "creative",
      tags: ["contemporary", "visual arts", "exhibition", "gallery", "artist"],
      description: "Auto-suggested: Framework for navigating contemporary arts institutions and networks.",
      weight: 1.0,
      createdAt: "",
    },
    {
      id: "",
      name: "Cultural Community Practice",
      type: "community",
      tags: ["community arts", "participatory", "grassroots", "local", "engagement"],
      description: "Auto-suggested: Community-centered arts practice and participatory programming.",
      weight: 1.0,
      createdAt: "",
    },
    {
      id: "",
      name: "Global Arts Identity",
      type: "global",
      tags: ["international", "diaspora", "multicultural", "cross-cultural", "global"],
      description: "Auto-suggested: International and cross-cultural artistic identity.",
      weight: 0.8,
      createdAt: "",
    },
  ],
  music: [
    {
      id: "",
      name: "Music Industry Landscape",
      type: "industry",
      tags: ["music industry", "streaming", "licensing", "performance", "touring"],
      description: "Auto-suggested: Understanding the commercial and creative music industry.",
      weight: 1.0,
      createdAt: "",
    },
    {
      id: "",
      name: "Live Music & Events Culture",
      type: "creative",
      tags: ["live music", "venue", "festival", "performance", "audience"],
      description: "Auto-suggested: Framework for live performance and event ecosystems.",
      weight: 1.0,
      createdAt: "",
    },
    {
      id: "",
      name: "Music Community Networks",
      type: "community",
      tags: ["musician", "local scene", "community", "independent", "underground"],
      description: "Auto-suggested: Local and regional music community frameworks.",
      weight: 0.9,
      createdAt: "",
    },
  ],
  nonprofit: [
    {
      id: "",
      name: "Mission-Driven Organizations",
      type: "community",
      tags: ["nonprofit", "mission", "social impact", "advocacy", "501c3"],
      description: "Auto-suggested: Framework for mission-aligned nonprofit structures.",
      weight: 1.2,
      createdAt: "",
    },
    {
      id: "",
      name: "Community Development Practice",
      type: "regional",
      tags: ["community development", "place-based", "residents", "neighborhood", "local"],
      description: "Auto-suggested: Place-based community development frameworks.",
      weight: 1.0,
      createdAt: "",
    },
  ],
  technology: [
    {
      id: "",
      name: "Tech Innovation Ecosystem",
      type: "industry",
      tags: ["startup", "innovation", "tech", "SaaS", "platform", "digital"],
      description: "Auto-suggested: Technology startup and innovation ecosystem.",
      weight: 1.0,
      createdAt: "",
    },
    {
      id: "",
      name: "Digital Community Building",
      type: "community",
      tags: ["online community", "digital", "social", "user", "engagement"],
      description: "Auto-suggested: Digital and online community frameworks.",
      weight: 0.9,
      createdAt: "",
    },
  ],
  education: [
    {
      id: "",
      name: "Learning Community Framework",
      type: "community",
      tags: ["learning", "education", "curriculum", "students", "teachers", "school"],
      description: "Auto-suggested: Educational community and learning ecosystem.",
      weight: 1.0,
      createdAt: "",
    },
    {
      id: "",
      name: "Cultural Education & Heritage",
      type: "mindset",
      tags: ["cultural education", "heritage", "history", "tradition", "identity"],
      description: "Auto-suggested: Cultural heritage and identity in educational contexts.",
      weight: 0.9,
      createdAt: "",
    },
  ],
  media: [
    {
      id: "",
      name: "Media Production Ecosystem",
      type: "creative",
      tags: ["media", "production", "content", "editorial", "publishing", "broadcast"],
      description: "Auto-suggested: Media production and content creation framework.",
      weight: 1.0,
      createdAt: "",
    },
    {
      id: "",
      name: "Audience & Community Media",
      type: "community",
      tags: ["audience", "community media", "local news", "storytelling", "narrative"],
      description: "Auto-suggested: Community-centered media and storytelling.",
      weight: 1.0,
      createdAt: "",
    },
  ],
};

const DIMENSION_ECOSYSTEM_SEEDS: Record<
  string,
  Omit<EcosystemResource, "id" | "createdAt" | "relevanceScore">[]
> = {
  business: [
    {
      name: "Small Business Development Center",
      type: "service",
      description: "Auto-suggested: Free consulting and training for small businesses and entrepreneurs.",
      url: "https://www.sba.gov/local-assistance/resource-partners/small-business-development-centers-sbdc",
      tags: ["business development", "consulting", "startup", "strategy"],
      sector: ["business", "entrepreneurship"],
      region: null,
    },
    {
      name: "Local Chamber of Commerce",
      type: "network",
      description: "Auto-suggested: Regional business network for connections, resources, and advocacy.",
      url: null,
      tags: ["business", "networking", "local", "commercial"],
      sector: ["business", "regional"],
      region: null,
    },
  ],
  community: [
    {
      name: "Community Foundation Network",
      type: "funding",
      description: "Auto-suggested: Local community foundations that fund community-based projects.",
      url: "https://www.cof.org/content/community-foundations",
      tags: ["community", "funding", "grants", "local", "nonprofit"],
      sector: ["community", "nonprofit"],
      region: null,
    },
    {
      name: "Nonprofit Resource Hub",
      type: "service",
      description: "Auto-suggested: Technical assistance and capacity building for nonprofits.",
      url: null,
      tags: ["nonprofit", "capacity building", "community", "support"],
      sector: ["nonprofit", "community"],
      region: null,
    },
  ],
  cultural: [
    {
      name: "National Endowment for the Arts",
      type: "funding",
      description: "Auto-suggested: Federal funding for arts and cultural organizations.",
      url: "https://www.arts.gov",
      tags: ["arts", "funding", "cultural", "creative", "grants"],
      sector: ["arts", "cultural"],
      region: null,
    },
    {
      name: "Cultural Alliance Network",
      type: "network",
      description: "Auto-suggested: Network connecting cultural organizations and practitioners.",
      url: null,
      tags: ["cultural", "arts", "network", "alliance", "community"],
      sector: ["arts", "cultural", "community"],
      region: null,
    },
  ],
  regional: [
    {
      name: "Regional Planning Association",
      type: "organization",
      description: "Auto-suggested: Regional planning and development organization for place-based initiatives.",
      url: null,
      tags: ["regional", "planning", "development", "local", "geographic"],
      sector: ["regional", "government"],
      region: null,
    },
    {
      name: "Local Government Economic Development Office",
      type: "service",
      description: "Auto-suggested: Municipal office supporting local business and community development.",
      url: null,
      tags: ["local government", "economic development", "regional", "city"],
      sector: ["government", "regional"],
      region: null,
    },
  ],
  creative: [
    {
      name: "Creative Capital",
      type: "funding",
      description: "Auto-suggested: Funding and support for innovative artists and creative practitioners.",
      url: "https://creative-capital.org",
      tags: ["creative", "arts", "funding", "innovation", "artist"],
      sector: ["arts", "creative"],
      region: null,
    },
    {
      name: "Co-working & Creative Studio Space",
      type: "venue",
      description: "Auto-suggested: Shared workspace for creative professionals and makers.",
      url: null,
      tags: ["studio", "workspace", "creative", "maker", "coworking"],
      sector: ["creative", "arts"],
      region: null,
    },
  ],
};

function alreadyExists(collection: unknown[], name: string): boolean {
  return (collection as Array<{ name: string }>).some(
    (i) => i.name.toLowerCase() === name.toLowerCase(),
  );
}

export function autoPopulateCulturalFrameworks(identity: Identity): void {
  const sector = identity.sector?.toLowerCase().replace(/\s+/g, "_") ?? "";
  const seeds = SECTOR_FRAMEWORK_SEEDS[sector];
  if (!seeds) return;

  const existing = readCollection<CulturalFramework>("cultural-frameworks");
  const now = new Date().toISOString();
  let added = false;

  for (const seed of seeds) {
    if (!alreadyExists(existing, seed.name)) {
      existing.push({ ...seed, id: generateId(), createdAt: now });
      added = true;
    }
  }

  if (added) {
    writeCollection("cultural-frameworks", existing);
  }
}

export function autoPopulateEcosystem(
  scores: DimensionScore[],
  inputs: AlgorithmInputs,
): void {
  const existing = readCollection<EcosystemResource>("ecosystem");
  const now = new Date().toISOString();
  let added = false;

  const weakOrAbsent = scores.filter(
    (s) => s.level === "absent" || s.level === "weak",
  );

  for (const score of weakOrAbsent) {
    const seeds = DIMENSION_ECOSYSTEM_SEEDS[score.dimension];
    if (!seeds) continue;

    const region = inputs.identity?.region ?? null;

    for (const seed of seeds.slice(0, 2)) {
      if (!alreadyExists(existing, seed.name)) {
        existing.push({
          ...seed,
          id: generateId(),
          region: seed.region ?? region,
          relevanceScore: Math.round((1 - score.normalizedScore) * 100),
          createdAt: now,
        });
        added = true;
      }
    }
  }

  if (added) {
    writeCollection("ecosystem", existing);
  }
}
