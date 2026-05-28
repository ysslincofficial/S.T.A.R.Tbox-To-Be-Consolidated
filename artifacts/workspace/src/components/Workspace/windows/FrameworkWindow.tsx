import React, { useState } from "react";
import { useListCulturalFrameworks } from "@workspace/api-client-react";
import { SectionWindow } from "../SectionWindow";
import { DraggableWindow } from "../DraggableWindow";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { ChevronDown } from "lucide-react";
import type { SectionWindowProps } from "../index";

export function FrameworkWindow({ isSelected, onSelect, onClose }: SectionWindowProps) {
  const { data: frameworks, isLoading } = useListCulturalFrameworks();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [filters, setFilters] = useState({ library: false, cultural: true, templates: false });

  const close = (id: string) => setClosed((p) => new Set([...p, id]));
  const visible = (frameworks || []).filter((f) => !closed.has(f.id));

  const addCardsMenu = (
    <div className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
        className="flex items-center gap-1 h-5 px-2 rounded text-[10px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        Add Cards <ChevronDown className="h-3 w-3" />
      </button>
      {menuOpen && (
        <div
          className="absolute right-0 top-6 z-50 bg-popover border border-border rounded-md shadow-md py-1 w-36"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Add Cards
          </div>
          {(["library", "cultural", "templates"] as const).map((key) => (
            <button
              key={key}
              onClick={() => setFilters((f) => ({ ...f, [key]: !f[key] }))}
              className="flex items-center gap-2 w-full px-2 py-1.5 text-sm hover:bg-muted transition-colors"
            >
              <span
                className={`h-3.5 w-3.5 rounded-sm border flex items-center justify-center text-primary-foreground ${
                  filters[key] ? "bg-primary border-primary" : "border-border"
                }`}
              >
                {filters[key] && <span className="text-[8px]">✓</span>}
              </span>
              <span className="capitalize text-xs">{key}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <SectionWindow
      title="Framework"
      isSelected={isSelected}
      onSelect={onSelect}
      onClose={onClose}
      headerActions={addCardsMenu}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : visible.length === 0 ? (
        <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
          Apply strategic lenses and analysis frameworks to your workspace.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((fw) => (
            <DraggableWindow
              key={fw.id}
              title={
                <div className="flex items-center gap-2">
                  <span>{fw.name}</span>
                  {fw.type && (
                    <Badge variant="outline" className="text-[10px] py-0 h-4">
                      {fw.type}
                    </Badge>
                  )}
                </div>
              }
              onClose={() => close(fw.id)}
              onClick={() => setSelected(fw.id)}
              isSelected={selected === fw.id}
            >
              <div className="space-y-2">
                {fw.description && (
                  <p className="text-sm text-muted-foreground">{fw.description}</p>
                )}
                {fw.tags && fw.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {fw.tags.map((t) => (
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
