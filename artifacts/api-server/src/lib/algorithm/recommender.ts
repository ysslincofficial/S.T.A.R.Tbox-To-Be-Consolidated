import type { AlgorithmInputs, Dimension, DimensionScore, EcosystemResource, Recommendation } from "./types";
import { generateId } from "../storage";

interface RecommendationTemplate {
  titleFn: (identity: AlgorithmInputs["identity"]) => string;
  rationale: string;
  actions: string[];
  priority: "high" | "medium" | "low";
}

const TEMPLATES: Record<Dimension, RecommendationTemplate[]> = {
  business: [
    {
      titleFn: (id) =>
        `Develop a revenue strategy for ${id?.sector ?? "your project"}`,
      rationale:
        "Business dimension is underrepresented. A clear revenue model or value exchange framework will strengthen long-term sustainability.",
      actions: [
        "Map out your core value proposition",
        "Identify potential revenue streams or funding sources",
        "Define your target customer or beneficiary clearly",
        "Research comparable business models in your sector",
        "Set measurable business milestones for the next 90 days",
      ],
      priority: "high",
    },
    {
      titleFn: () => "Establish a market positioning framework",
      rationale:
        "Positioning in your market or community context will help focus resources and communicate value effectively.",
      actions: [
        "Conduct a competitive landscape scan",
        "Write a one-sentence positioning statement",
        "Identify your top three differentiators",
        "Validate assumptions with 3-5 potential users or partners",
      ],
      priority: "medium",
    },
  ],
  community: [
    {
      titleFn: () => "Build a community engagement strategy",
      rationale:
        "Community dimension is weak. Structured engagement will create durable relationships and amplify impact.",
      actions: [
        "Identify 5-10 key community stakeholders to connect with",
        "Design a participatory input process for the people you serve",
        "Establish recurring touchpoints (events, check-ins, channels)",
        "Create a feedback loop so community members shape outcomes",
        "Map existing community organizations you can partner with",
      ],
      priority: "high",
    },
    {
      titleFn: () => "Develop a partnership and coalition-building plan",
      rationale:
        "Formal partnerships increase reach, credibility, and resource access in your target community.",
      actions: [
        "List 3-5 organizations whose mission aligns with yours",
        "Draft a brief mutual-benefit partnership pitch",
        "Set up initial conversations within the next 30 days",
        "Define clear roles and expectations for each partnership",
      ],
      priority: "medium",
    },
  ],
  cultural: [
    {
      titleFn: () => "Integrate diverse cultural perspectives into your framework",
      rationale:
        "Cultural dimension is underdeveloped. Explicitly incorporating cultural lenses will increase relevance and resonance across communities.",
      actions: [
        "Document the cultural contexts most relevant to your project",
        "Conduct cultural competency review of all current materials",
        "Consult with community members from relevant cultural backgrounds",
        "Add cultural tags to all brainstorm items and ecosystem resources",
        "Research cultural protocols relevant to your region and sector",
      ],
      priority: "high",
    },
    {
      titleFn: () => "Create a cultural narrative framework",
      rationale:
        "A structured narrative that honors cultural context will deepen authenticity and community trust.",
      actions: [
        "Identify the core cultural stories that underpin your work",
        "Map those stories to your project goals and values",
        "Develop culturally specific communication materials",
        "Pilot materials with target cultural communities",
      ],
      priority: "medium",
    },
  ],
  regional: [
    {
      titleFn: (id) =>
        `Deepen regional context for ${id?.region ?? "your target area"}`,
      rationale:
        "Regional dimension is weak. Grounding your work in specific geographic context increases local relevance and impact.",
      actions: [
        "Map key regional assets, institutions, and stakeholders",
        "Research regional policies and initiatives that intersect with your work",
        "Identify regional funding opportunities and grants",
        "Connect with local government, chambers, or regional networks",
        "Document regional challenges that your project can address",
      ],
      priority: "high",
    },
    {
      titleFn: () => "Develop a place-based impact strategy",
      rationale:
        "Place-based strategies anchor your work in specific community realities and increase measurability.",
      actions: [
        "Define your geographic scope clearly (neighborhood, city, region)",
        "Gather demographic and economic data for your area",
        "Identify 3 hyper-local partners or champions",
        "Design outcomes that are measurable at the regional level",
      ],
      priority: "medium",
    },
  ],
  creative: [
    {
      titleFn: () => "Develop a creative expression and visual identity strategy",
      rationale:
        "Creative dimension is underrepresented. Investing in creative assets will strengthen communication and community connection.",
      actions: [
        "Define the visual and tonal identity of your project",
        "Commission or develop core creative assets (logo, palette, tone of voice)",
        "Identify creative collaborators or partners in your network",
        "Create a content strategy that incorporates creative storytelling",
        "Build a creative portfolio or showcase to demonstrate impact",
      ],
      priority: "high",
    },
    {
      titleFn: () => "Launch a creative programming or events initiative",
      rationale:
        "Creative programming builds visibility, community engagement, and cultural credibility.",
      actions: [
        "Brainstorm 3-5 creative event or programming concepts",
        "Identify venues and partners for creative events",
        "Develop a content calendar for creative outputs",
        "Set metrics for creative engagement (attendance, shares, etc.)",
      ],
      priority: "medium",
    },
  ],
};

function matchEcosystemResources(
  dim: Dimension,
  resources: EcosystemResource[],
): string[] {
  const matched = resources.filter((r) => {
    const tags = r.tags.map((t) => t.toLowerCase());
    const sectors = r.sector.map((s) => s.toLowerCase());
    const dimKeywords: Record<Dimension, string[]> = {
      business: ["business", "funding", "investment", "commercial", "market", "finance"],
      community: ["community", "nonprofit", "social", "network", "coalition", "partner"],
      cultural: ["culture", "art", "heritage", "diversity", "identity", "tradition"],
      regional: ["regional", "local", "geographic", "city", "district", "place"],
      creative: ["creative", "design", "media", "art", "visual", "content", "production"],
    };
    const kws = dimKeywords[dim];
    return (
      tags.some((t) => kws.some((k) => t.includes(k))) ||
      sectors.some((s) => kws.some((k) => s.includes(k))) ||
      r.type === "funding" && dim === "business" ||
      r.type === "organization" && (dim === "community" || dim === "cultural") ||
      r.type === "venue" && (dim === "creative" || dim === "regional") ||
      r.type === "network" && (dim === "community" || dim === "regional") ||
      r.type === "partner" && dim === "community"
    );
  });
  return matched
    .sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))
    .slice(0, 3)
    .map((r) => r.name);
}

export function generateRecommendations(
  scores: DimensionScore[],
  inputs: AlgorithmInputs,
): Recommendation[] {
  const recommendations: Recommendation[] = [];
  const now = new Date().toISOString();

  const sorted = [...scores].sort((a, b) => a.normalizedScore - b.normalizedScore);

  for (const score of sorted) {
    if (score.level === "absent" || score.level === "weak") {
      const templates = TEMPLATES[score.dimension];
      const primaryTemplate = templates[0];
      const relatedResources = matchEcosystemResources(
        score.dimension,
        inputs.ecosystem,
      );

      recommendations.push({
        id: generateId(),
        title: primaryTemplate.titleFn(inputs.identity),
        category: score.dimension,
        priority: score.level === "absent" ? "high" : primaryTemplate.priority,
        rationale: primaryTemplate.rationale,
        actions: primaryTemplate.actions,
        relatedResources,
        status: "pending",
        score: Math.round((1 - score.normalizedScore) * 100),
        source: "algorithmic",
        notes: null,
        createdAt: now,
      });

      if (score.level === "absent" && templates[1]) {
        const secondary = templates[1];
        recommendations.push({
          id: generateId(),
          title: secondary.titleFn(inputs.identity),
          category: score.dimension,
          priority: secondary.priority,
          rationale: secondary.rationale,
          actions: secondary.actions,
          relatedResources,
          status: "pending",
          score: Math.round((1 - score.normalizedScore) * 80),
          source: "algorithmic",
          notes: null,
          createdAt: now,
        });
      }
    }
  }

  for (const score of sorted) {
    if (score.level === "moderate") {
      const templates = TEMPLATES[score.dimension];
      if (templates[1]) {
        const template = templates[1];
        const relatedResources = matchEcosystemResources(
          score.dimension,
          inputs.ecosystem,
        );
        recommendations.push({
          id: generateId(),
          title: template.titleFn(inputs.identity),
          category: score.dimension,
          priority: "low",
          rationale: `${score.dimension.charAt(0).toUpperCase() + score.dimension.slice(1)} is present but has room for growth. ${template.rationale}`,
          actions: template.actions,
          relatedResources,
          status: "pending",
          score: Math.round((1 - score.normalizedScore) * 60),
          source: "algorithmic",
          notes: null,
          createdAt: now,
        });
      }
    }
  }

  return recommendations.sort((a, b) => b.score - a.score);
}

export function buildAnalysisSummary(
  scores: DimensionScore[],
  inputs: AlgorithmInputs,
): string {
  const strong = scores.filter((s) => s.level === "strong").map((s) => s.dimension);
  const weak = scores
    .filter((s) => s.level === "weak" || s.level === "absent")
    .map((s) => s.dimension);

  const parts: string[] = [];

  const inputCount =
    (inputs.identity ? 1 : 0) +
    inputs.frameworks.length +
    inputs.integrations.length +
    inputs.brainstorm.length;

  parts.push(
    `Analysis based on ${inputCount} inputs across ${scores.length} dimensions.`,
  );

  if (strong.length > 0) {
    parts.push(
      `Strong coverage in: ${strong.join(", ")}.`,
    );
  }
  if (weak.length > 0) {
    parts.push(
      `Key gaps identified in: ${weak.join(", ")} — these are the highest-priority areas for development.`,
    );
  }
  if (strong.length === 0 && weak.length === 0) {
    parts.push(
      "Coverage is moderate across all dimensions. Add more inputs to sharpen the analysis.",
    );
  }
  if (inputs.ecosystem.length > 0) {
    parts.push(
      `${inputs.ecosystem.length} ecosystem resource(s) available to support recommendations.`,
    );
  } else {
    parts.push(
      "No ecosystem resources added yet — adding resources will enable specific partnership and funding recommendations.",
    );
  }

  return parts.join(" ");
}
