import React, { useState } from "react";
import { useGetLatestAiAnalysis } from "@workspace/api-client-react";
import { SectionWindow } from "../SectionWindow";
import { DraggableWindow } from "../DraggableWindow";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionWindowProps } from "../index";

export function OptimizationWindow({ isSelected, onSelect, onClose }: SectionWindowProps) {
  const { data: analysis, isLoading } = useGetLatestAiAnalysis();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);

  const close = (id: string) => setClosed((p) => new Set([...p, id]));

  const recommendations: string[] = analysis?.recommendations || [];

  return (
    <SectionWindow
      title="Optimization"
      isSelected={isSelected}
      onSelect={onSelect}
      onClose={onClose}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : recommendations.length === 0 ? (
        <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
          No optimization recommendations yet. Run an AI analysis to generate them.
        </div>
      ) : (
        <div className="space-y-3">
          {recommendations.map((rec, i) => {
            const key = `rec-${i}`;
            if (closed.has(key)) return null;
            return (
              <DraggableWindow
                key={key}
                title={`Recommendation ${i + 1}`}
                onClose={() => close(key)}
                onClick={() => setSelected(key)}
                isSelected={selected === key}
              >
                <p className="text-sm text-muted-foreground">{rec}</p>
              </DraggableWindow>
            );
          })}
        </div>
      )}
    </SectionWindow>
  );
}
