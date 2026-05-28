import React, { useState } from "react";
import { useListInventoryItems, useListInventoryRounds } from "@workspace/api-client-react";
import { SectionWindow } from "../SectionWindow";
import { DraggableWindow } from "../DraggableWindow";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { SectionWindowProps } from "../index";

export function InventoryWindow({ isSelected, onSelect, onClose }: SectionWindowProps) {
  const { data: items, isLoading: itemsLoading } = useListInventoryItems();
  const { data: rounds, isLoading: roundsLoading } = useListInventoryRounds();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);

  const close = (id: string) => setClosed((p) => new Set([...p, id]));
  const isLoading = itemsLoading || roundsLoading;

  const collections = Array.from(
    new Set((items || []).map((i) => i.collection).filter(Boolean))
  ) as string[];

  return (
    <SectionWindow
      title="Inventory"
      isSelected={isSelected}
      onSelect={onSelect}
      onClose={onClose}
      width={380}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : (
        <div className="space-y-3">
          {!closed.has("summary") && (
            <DraggableWindow
              title="Summary"
              onClose={() => close("summary")}
              onClick={() => setSelected("summary")}
              isSelected={selected === "summary"}
            >
              <div className="space-y-1.5 text-sm">
                <div>
                  <span className="text-muted-foreground">Total items: </span>
                  {items?.length ?? 0}
                </div>
                <div>
                  <span className="text-muted-foreground">Total rounds: </span>
                  {rounds?.length ?? 0}
                </div>
                {collections.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {collections.map((c) => (
                      <Badge key={c} variant="outline" className="text-[10px] px-1.5 py-0 capitalize">
                        {c}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </DraggableWindow>
          )}

          {!closed.has("rounds") && rounds && rounds.length > 0 && (
            <DraggableWindow
              title="Recent Rounds"
              onClose={() => close("rounds")}
              onClick={() => setSelected("rounds")}
              isSelected={selected === "rounds"}
            >
              <div className="space-y-2">
                {rounds.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground capitalize">{r.collection}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {r.totalItems ?? 0} items
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </DraggableWindow>
          )}

          {collections.map((col) => {
            const key = `col-${col}`;
            if (closed.has(key)) return null;
            const colItems = (items || []).filter((i) => i.collection === col);
            return (
              <DraggableWindow
                key={key}
                title={
                  <div className="flex items-center gap-2">
                    <span className="capitalize">{col}</span>
                    <Badge variant="secondary" className="text-[10px] py-0 h-4">
                      {colItems.length}
                    </Badge>
                  </div>
                }
                onClose={() => close(key)}
                onClick={() => setSelected(key)}
                isSelected={selected === key}
              >
                <div className="space-y-1">
                  {colItems.slice(0, 5).map((item) => (
                    <div key={item.id} className="text-sm text-muted-foreground truncate">
                      {item.title}
                    </div>
                  ))}
                  {colItems.length > 5 && (
                    <div className="text-xs text-muted-foreground pt-1">
                      +{colItems.length - 5} more
                    </div>
                  )}
                </div>
              </DraggableWindow>
            );
          })}
        </div>
      )}
    </SectionWindow>
  );
}
