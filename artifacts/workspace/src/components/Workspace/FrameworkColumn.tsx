import React, { useState } from "react";
import { useListCulturalFrameworks } from "@workspace/api-client-react";
import { DraggableWindow } from "./DraggableWindow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export function FrameworkColumn() {
  const { data: frameworks, isLoading } = useListCulturalFrameworks();
  const [closedWindows, setClosedWindows] = useState<Set<string>>(new Set());
  const [selectedWindow, setSelectedWindow] = useState<string | null>(null);

  const [options, setOptions] = useState({
    library: false,
    cultural: true,
    templates: false,
  });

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

  const visibleFrameworks = frameworks?.filter(f => !closedWindows.has(f.id)) || [];

  return (
    <div className="flex flex-col h-full border-r bg-muted/10">
      <div className="p-3 border-b bg-background flex items-center justify-between shrink-0">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Framework
        </h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 text-xs font-medium text-muted-foreground">
              Options
              <Settings2 className="ml-2 h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="text-xs text-muted-foreground uppercase tracking-wider">ADD CARDS</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={options.library}
              onCheckedChange={(c) => setOptions(o => ({ ...o, library: c }))}
            >
              Library
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={options.cultural}
              onCheckedChange={(c) => setOptions(o => ({ ...o, cultural: c }))}
            >
              Cultural
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={options.templates}
              onCheckedChange={(c) => setOptions(o => ({ ...o, templates: c }))}
            >
              Templates
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : visibleFrameworks.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
            Apply strategic lenses and analysis frameworks to your workspace.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleFrameworks.map((fw) => (
              <DraggableWindow
                key={fw.id}
                title={
                  <div className="flex items-center space-x-2">
                    <span>{fw.name}</span>
                    <Badge variant="outline" className="text-[10px] py-0 h-4">
                      {fw.type}
                    </Badge>
                  </div>
                }
                onClose={() => handleClose(fw.id)}
                onClick={() => handleSelect(fw.id)}
                isSelected={selectedWindow === fw.id}
              >
                <div className="space-y-2">
                  {fw.description && <p className="text-muted-foreground">{fw.description}</p>}
                  {fw.tags && fw.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {fw.tags.map(t => (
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
