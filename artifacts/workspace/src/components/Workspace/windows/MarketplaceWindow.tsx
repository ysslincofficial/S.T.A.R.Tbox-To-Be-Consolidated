import React from "react";
import { SectionWindow } from "../SectionWindow";
import { Store } from "lucide-react";
import type { SectionWindowProps } from "../index";

export function MarketplaceWindow({ isSelected, onSelect, onClose }: SectionWindowProps) {
  return (
    <SectionWindow
      title="Marketplace"
      isSelected={isSelected}
      onSelect={onSelect}
      onClose={onClose}
    >
      <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
        <Store className="h-10 w-10 text-muted-foreground/40" />
        <div>
          <p className="text-sm font-medium text-foreground">Marketplace</p>
          <p className="text-xs text-muted-foreground mt-1">
            Browse plugins, templates, and integrations to extend your workspace.
          </p>
        </div>
        <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded">
          Coming soon
        </span>
      </div>
    </SectionWindow>
  );
}
