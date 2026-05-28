import React, { useState } from "react";
import { useGetLatestAiAnalysis } from "@workspace/api-client-react";
import { SectionWindow } from "../SectionWindow";
import { DraggableWindow } from "../DraggableWindow";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionWindowProps } from "../index";

export function SynthesizeWindow({ isSelected, onSelect, onClose }: SectionWindowProps) {
  const { data: analysis, isLoading } = useGetLatestAiAnalysis();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);

  const close = (id: string) => setClosed((p) => new Set([...p, id]));

  return (
    <SectionWindow
      title="Synthesize"
      isSelected={isSelected}
      onSelect={onSelect}
      onClose={onClose}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : !analysis ? (
        <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
          No analysis yet. Click Submit to run AI synthesis.
        </div>
      ) : (
        <div className="space-y-3">
          {!closed.has("summary") && analysis.summary && (
            <DraggableWindow
              title="Summary"
              onClose={() => close("summary")}
              onClick={() => setSelected("summary")}
              isSelected={selected === "summary"}
            >
              <p className="text-sm text-muted-foreground">{analysis.summary}</p>
            </DraggableWindow>
          )}

          {!closed.has("insights") && analysis.insights && analysis.insights.length > 0 && (
            <DraggableWindow
              title="Insights"
              onClose={() => close("insights")}
              onClick={() => setSelected("insights")}
              isSelected={selected === "insights"}
            >
              <ul className="list-disc pl-4 space-y-1 text-sm text-muted-foreground">
                {analysis.insights.map((insight: string, i: number) => (
                  <li key={i}>{insight}</li>
                ))}
              </ul>
            </DraggableWindow>
          )}

          {!closed.has("actions") && analysis.actions && analysis.actions.length > 0 && (
            <DraggableWindow
              title="Actions"
              onClose={() => close("actions")}
              onClick={() => setSelected("actions")}
              isSelected={selected === "actions"}
            >
              <ul className="list-disc pl-4 space-y-1 text-sm text-muted-foreground">
                {analysis.actions.map((action: string, i: number) => (
                  <li key={i}>{action}</li>
                ))}
              </ul>
            </DraggableWindow>
          )}

          {!closed.has("meta") && (
            <DraggableWindow
              title="Meta"
              onClose={() => close("meta")}
              onClick={() => setSelected("meta")}
              isSelected={selected === "meta"}
            >
              <div className="space-y-1 text-sm">
                <div>
                  <span className="text-muted-foreground">Run: </span>
                  {new Date(analysis.createdAt).toLocaleString()}
                </div>
                {analysis.confidence !== undefined && (
                  <div>
                    <span className="text-muted-foreground">Confidence: </span>
                    {Math.round(analysis.confidence * 100)}%
                  </div>
                )}
              </div>
            </DraggableWindow>
          )}
        </div>
      )}
    </SectionWindow>
  );
}
