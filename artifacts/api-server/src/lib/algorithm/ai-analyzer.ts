/**
 * Layer 2 — AI Analysis
 *
 * Takes the completed algorithmic analysis (Layer 1) and produces a deeper
 * interpretive report. The report has two parts:
 *   1. Findings — narrative interpretation of what the algorithm found
 *   2. Actions — structured outputs that write back into the system as inputs
 *      for the next algorithmic cycle (closing the loop)
 *
 * The Mistral API call is scaffolded but not yet active. The placeholder
 * returns a structured stub so the full pipeline and feedback loop can be
 * tested before the AI integration goes live.
 *
 * To activate: replace the placeholder block with the Mistral call.
 */

import { generateId } from "../storage";
import type {
  AIAnalysisReport,
  AIRecommendation,
  AISuggestedFramework,
  AISuggestedResource,
  AnalysisResult,
  Dimension,
} from "./types";

// ---------------------------------------------------------------------------
// Prompt builder — produces the structured context sent to the AI
// ---------------------------------------------------------------------------

function buildPrompt(analysis: AnalysisResult): string {
  const { scores, insights, summary, gaps, strengths } = analysis;
  const identity = null; // identity is embedded in summary and scores

  const scoreSummary = scores
    .map((s) => `  ${s.dimension}: ${s.level} (normalized ${s.normalizedScore}) — tags: ${s.contributingTags.slice(0, 5).join(", ")}`)
    .join("\n");

  const tagCloud = insights.allTags
    .slice(0, 20)
    .map((t) => `${t.tag}(${t.count})`)
    .join(", ");

  const coOccurrence = insights.tagCoOccurrence
    .slice(0, 10)
    .map((p) => `${p.tagA}↔${p.tagB}(${p.count})`)
    .join(", ");

  return `
You are an expert strategic analyst. Below is an algorithmic profile of a project or individual built from their interactions with an analysis system. Your task is to produce a structured interpretive report.

## Algorithmic Summary
${summary}

## Dimension Scores
${scoreSummary}

## Identified Gaps
${gaps.length > 0 ? gaps.join(", ") : "None"}

## Identified Strengths
${strengths.length > 0 ? strengths.join(", ") : "None"}

## Tag Cloud (top 20)
${tagCloud}

## Tag Co-occurrence (top 10 pairs)
${coOccurrence}

## Confidence: ${insights.confidenceLabel} | Coherence: ${insights.coherenceLabel} | Momentum: ${insights.momentumLabel}

## Named Entities
Places: ${insights.namedEntitySummary.topPlaces.join(", ") || "none"}
Organizations: ${insights.namedEntitySummary.topOrganizations.join(", ") || "none"}

Produce a JSON response with this exact structure:
{
  "findings": {
    "summary": "<2-3 sentence narrative of what this profile reveals>",
    "dimensionInterpretations": {
      "<dimension>": "<what this dimension's level means specifically for this project>"
    },
    "patternInsights": ["<insight 1>", "<insight 2>", "<insight 3>"],
    "archetypeMatches": [
      { "name": "<archetype name>", "description": "<what this archetype is>", "relevance": "<why it matches this profile>" }
    ],
    "crossDimensionalThemes": ["<theme that spans multiple dimensions>"]
  },
  "actions": {
    "recommendations": [
      { "title": "...", "rationale": "...", "actions": ["..."], "category": "<dimension>", "priority": "high|medium|low" }
    ],
    "suggestedFrameworks": [
      { "name": "...", "type": "regional|industry|community|creative|mindset|global", "tags": ["..."], "description": "...", "rationale": "..." }
    ],
    "suggestedResources": [
      { "name": "...", "type": "funding|partner|venue|service|tool|network|event|organization", "description": "...", "tags": ["..."], "rationale": "..." }
    ]
  }
}
`.trim();
}

// ---------------------------------------------------------------------------
// Mistral call — PLACEHOLDER (replace this block to activate)
// ---------------------------------------------------------------------------

async function callAI(prompt: string): Promise<{
  findings: AIAnalysisReport["findings"];
  actions: AIAnalysisReport["actions"];
} | null> {
  // =========================================================================
  // TODO: Replace this placeholder with the Mistral API call.
  //
  // Example structure (once Mistral integration is connected):
  //
  // const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
  //   method: "POST",
  //   headers: {
  //     "Authorization": `Bearer ${process.env.MISTRAL_API_KEY}`,
  //     "Content-Type": "application/json",
  //   },
  //   body: JSON.stringify({
  //     model: "mistral-large-latest",
  //     messages: [{ role: "user", content: prompt }],
  //     response_format: { type: "json_object" },
  //   }),
  // });
  // const data = await response.json();
  // return JSON.parse(data.choices[0].message.content);
  // =========================================================================

  // Placeholder — returns null so the caller knows AI is not yet active
  void prompt;
  return null;
}

// ---------------------------------------------------------------------------
// Placeholder report — returned when AI is not yet connected
// ---------------------------------------------------------------------------

function buildPlaceholderReport(analysis: AnalysisResult): {
  findings: AIAnalysisReport["findings"];
  actions: AIAnalysisReport["actions"];
} {
  const strong = analysis.strengths;
  const gaps = analysis.gaps;
  const topTags = analysis.insights.allTags.slice(0, 5).map((t) => t.tag);

  const dimensionInterpretations: Partial<Record<Dimension, string>> = {};
  for (const score of analysis.scores) {
    dimensionInterpretations[score.dimension] =
      `[Placeholder] ${score.dimension} is ${score.level} — AI interpretation will appear here once Mistral is connected.`;
  }

  return {
    findings: {
      summary: `[Placeholder] This profile shows ${strong.length > 0 ? `strength in ${strong.join(" and ")}` : "an early-stage project across all dimensions"}${gaps.length > 0 ? `, with gaps in ${gaps.join(", ")}` : ""}. Full AI interpretation will appear here once Mistral is connected.`,
      dimensionInterpretations,
      patternInsights: [
        `[Placeholder] Top recurring themes: ${topTags.join(", ")}.`,
        "[Placeholder] Cross-source pattern analysis will appear here.",
        "[Placeholder] Behavioral engagement pattern will appear here.",
      ],
      archetypeMatches: [
        {
          name: "[Placeholder] Archetype",
          description: "AI-matched archetype from international frameworks will appear here.",
          relevance: "Relevance explanation will appear here once Mistral is connected.",
        },
      ],
      crossDimensionalThemes: [
        "[Placeholder] Cross-dimensional themes will be identified by the AI layer.",
      ],
    },
    actions: {
      recommendations: [],
      suggestedFrameworks: [],
      suggestedResources: [],
    },
  };
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export async function runAIAnalysis(analysis: AnalysisResult): Promise<AIAnalysisReport> {
  const now = new Date().toISOString();
  const prompt = buildPrompt(analysis);

  let aiResult = await callAI(prompt);
  const isPlaceholder = aiResult === null;

  if (isPlaceholder) {
    aiResult = buildPlaceholderReport(analysis);
  }

  return {
    id: generateId(),
    findings: aiResult.findings,
    actions: aiResult.actions,
    basedOnAnalyzedAt: analysis.analyzedAt,
    model: isPlaceholder ? "placeholder" : "mistral-large",
    status: isPlaceholder ? "placeholder" : "generated",
    generatedAt: now,
  };
}
