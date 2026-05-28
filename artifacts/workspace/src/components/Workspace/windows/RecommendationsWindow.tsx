import React, { useState } from "react";
import { useListInventoryItems } from "@workspace/api-client-react";
import { SectionWindow } from "../SectionWindow";
import { DraggableWindow } from "../DraggableWindow";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { SectionWindowProps } from "../index";

export function RecommendationsWindow({ isSelected, onSelect, onClose }: SectionWindowProps) {
  const { data: items, isLoading } = useListInventoryItems({ collection: "recommendations" });
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);

  const close = (id: string) => setClosed((p) => new Set([...p, id]));
  const visible = (items || []).filter((i) => !closed.has(i.id));

  return (
    <SectionWindow
      title="Recommendations"
      isSelected={isSelected}
      onSelect={onSelect}
      onClose={onClose}
      width={380}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : visible.length === 0 ? (
        <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
          No recommendations yet. Submit an analysis to surface actionable suggestions.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <DraggableWindow
              key={item.id}
              title={item.title}
              onClose={() => close(item.id)}
              onClick={() => setSelected(item.id)}
              isSelected={selected === item.id}
            >
              <div className="space-y-2">
                {item.content && (
                  <p className="text-sm text-muted-foreground line-clamp-4">{item.content}</p>
                )}
                {item.tags && item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.tags.map((t) => (
                      <Badge key={t} variant="secondary" className="text-[10px] px-1.5 py-0">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </DraggableWindow>
          ))}
        </div>
      )}
    </SectionWindow>
  );
}
