/**
 * Layer 2 — AI Analysis
 *
 * Takes the completed algorithmic analysis (Layer 1) and produces a deeper
 * interpretive report. The report has two parts:
 *   1. Findings — narrative interpretation of what the algorithm found
 *   2. Actions — structured outputs that write back into the system as inputs
 *      for the next algorithmic cycle (closing the loop)
 *
 * NOTE: This module is COMPLETELY SEPARATE from the algorithmic Layer 1.
 * Layer 1 (algorithm/) runs deterministically with no AI dependency.
 * Layer 2 (this file) only runs when explicitly triggered via POST /api/analyze/ai
 * and requires a valid Mistral API key to be passed in the request.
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

  const scoreSummary = scores
    .map(
      (s) =>
        `  ${s.dimension}: ${s.level} (normalized ${s.normalizedScore}) — tags: ${s.contributingTags.slice(0, 5).join(", ")}`,
    )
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
// Mistral API call — active when an apiKey is provided
// ---------------------------------------------------------------------------

async function callMistral(
  prompt: string,
  apiKey: string,
): Promise<{ findings: AIAnalysisReport["findings"]; actions: AIAnalysisReport["actions"] } | null> {
  const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "mistral-large-latest",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Mistral API error ${response.status}: ${errorText}`);
  }

  const data = (await response.json()) as {
    choices: { message: { content: string } }[];
  };

  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Mistral returned empty content");

  return JSON.parse(content) as {
    findings: AIAnalysisReport["findings"];
    actions: AIAnalysisReport["actions"];
  };
}

// ---------------------------------------------------------------------------
// Placeholder report — returned when no API key is provided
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
      `[Placeholder] ${score.dimension} is ${score.level} — AI interpretation will appear here once a Mistral API key is provided.`;
  }

  return {
    findings: {
      summary: `[Placeholder] This profile shows ${strong.length > 0 ? `strength in ${strong.join(" and ")}` : "an early-stage project across all dimensions"}${gaps.length > 0 ? `, with gaps in ${gaps.join(", ")}` : ""}. Provide a Mistral API key and click Submit to generate a full AI report.`,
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
          relevance: "Relevance explanation will appear here once a Mistral API key is provided.",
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
// apiKey — optional Mistral API key. If omitted, returns a placeholder report.
// ---------------------------------------------------------------------------

export async function runAIAnalysis(
  analysis: AnalysisResult,
  apiKey?: string,
): Promise<AIAnalysisReport> {
  const now = new Date().toISOString();
  const prompt = buildPrompt(analysis);

  let aiResult: { findings: AIAnalysisReport["findings"]; actions: AIAnalysisReport["actions"] } | null = null;
  let isPlaceholder = false;

  if (apiKey?.trim()) {
    // Live Mistral call
    aiResult = await callMistral(prompt, apiKey.trim());
  } else {
    isPlaceholder = true;
    aiResult = buildPlaceholderReport(analysis);
  }

  return {
    id: generateId(),
    findings: aiResult!.findings,
    actions: aiResult!.actions,
    basedOnAnalyzedAt: analysis.analyzedAt,
    model: isPlaceholder ? "placeholder" : "mistral-large-latest",
    status: isPlaceholder ? "placeholder" : "generated",
    generatedAt: now,
  };
}
