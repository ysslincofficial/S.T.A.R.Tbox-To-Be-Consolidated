import React, { useState } from "react";
import { useListIntegrations } from "@workspace/api-client-react";
import { SectionWindow } from "../SectionWindow";
import { DraggableWindow } from "../DraggableWindow";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { SectionWindowProps } from "../index";

export function IntegrationsWindow({ isSelected, onSelect, onClose }: SectionWindowProps) {
  const { data: integrations, isLoading } = useListIntegrations();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);

  const close = (id: string) => setClosed((p) => new Set([...p, id]));
  const visible = (integrations || []).filter((i) => !closed.has(i.id));

  return (
    <SectionWindow
      title="Integrations"
      isSelected={isSelected}
      onSelect={onSelect}
      onClose={onClose}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : visible.length === 0 ? (
        <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
          Connect data sources to enrich your workspace.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((integration) => (
            <DraggableWindow
              key={integration.id}
              title={
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate">{integration.name}</span>
                  {integration.type && (
                    <Badge variant="outline" className="text-[10px] py-0 h-4 uppercase shrink-0">
                      {integration.type}
                    </Badge>
                  )}
                  <div
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      integration.status === "active"
                        ? "bg-green-500"
                        : integration.status === "error"
                        ? "bg-red-500"
                        : "bg-gray-400"
                    }`}
                  />
                </div>
              }
              onClose={() => close(integration.id)}
              onClick={() => setSelected(integration.id)}
              isSelected={selected === integration.id}
            >
              <div className="space-y-1.5 text-sm">
                {integration.url && (
                  <div className="text-xs text-muted-foreground truncate" title={integration.url}>
                    {integration.url}
                  </div>
                )}
                {integration.lastSynced && (
                  <div className="text-xs text-muted-foreground">
                    Synced: {new Date(integration.lastSynced).toLocaleDateString()}
                  </div>
                )}
                {integration.notes && (
                  <div className="text-xs bg-muted p-2 rounded">{integration.notes}</div>
                )}
                {integration.tags && integration.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {integration.tags.slice(0, 5).map((t) => (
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
