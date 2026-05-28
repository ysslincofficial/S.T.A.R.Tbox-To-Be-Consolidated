import React, { useState } from "react";
import { useListIntegrations } from "@workspace/api-client-react";
import { DraggableWindow } from "./DraggableWindow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function IntegrationsColumn() {
  const { data: integrations, isLoading } = useListIntegrations();
  const [closedWindows, setClosedWindows] = useState<Set<string>>(new Set());
  const [selectedWindow, setSelectedWindow] = useState<string | null>(null);

  const handleClose = (id: string) => {
    setClosedWindows((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleSelect = (id: string) => {
    setSelectedWindow(id);
  };

  const visibleIntegrations = integrations?.filter(i => !closedWindows.has(i.id)) || [];

  return (
    <div className="flex flex-col h-full bg-muted/10">
      <div className="p-3 border-b bg-background flex items-center justify-between shrink-0">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Integrations
        </h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 text-xs font-medium text-muted-foreground">
              Options
              <Settings2 className="ml-2 h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 p-2">
            <div className="text-xs text-muted-foreground">No options available</div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : visibleIntegrations.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
            Connect data sources to enrich your workspace.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleIntegrations.map((integration) => (
              <DraggableWindow
                key={integration.id}
                title={
                  <div className="flex items-center space-x-2">
                    <span className="truncate max-w-[120px] block">{integration.name}</span>
                    <Badge variant="outline" className="text-[10px] py-0 h-4 uppercase shrink-0">
                      {integration.type}
                    </Badge>
                    <div
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        integration.status === "active" ? "bg-green-500" :
                        integration.status === "error" ? "bg-red-500" : "bg-gray-400"
                      }`}
                    />
                  </div>
                }
                onClose={() => handleClose(integration.id)}
                onClick={() => handleSelect(integration.id)}
                isSelected={selectedWindow === integration.id}
              >
                <div className="space-y-2">
                  <div className="text-xs text-muted-foreground truncate" title={integration.url}>
                    {integration.url}
                  </div>
                  {integration.lastSynced && (
                    <div className="text-xs text-muted-foreground">
                      Synced: {new Date(integration.lastSynced).toLocaleDateString()}
                    </div>
                  )}
                  {integration.notes && (
                    <div className="text-xs mt-1 bg-muted p-2 rounded">
                      {integration.notes}
                    </div>
                  )}
                  {integration.tags && integration.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {integration.tags.slice(0, 5).map(t => (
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
      </div>
    </div>
  );
}
