import React from "react";
import {
  User,
  LayoutGrid,
  Puzzle,
  Lightbulb,
  FlaskConical,
  Gauge,
  Globe,
  Sparkles,
  Store,
  Archive,
} from "lucide-react";
import type { SectionId } from "./index";

const SECTIONS: Array<{ id: SectionId; label: string; icon: React.ElementType }> = [
  { id: "identity", label: "Identity", icon: User },
  { id: "framework", label: "Framework", icon: LayoutGrid },
  { id: "integrations", label: "Integrations", icon: Puzzle },
  { id: "brainstorm", label: "Brainstorm", icon: Lightbulb },
  { id: "synthesize", label: "Synthesize", icon: FlaskConical },
  { id: "optimization", label: "Optimization", icon: Gauge },
  { id: "ecosystem", label: "Ecosystem", icon: Globe },
  { id: "recommendations", label: "Recommendations", icon: Sparkles },
  { id: "marketplace", label: "Marketplace", icon: Store },
  { id: "inventory", label: "Inventory", icon: Archive },
];

interface Props {
  openSections: SectionId[];
  onToggle: (id: SectionId) => void;
}

export function SectionNav({ openSections, onToggle }: Props) {
  const openSet = new Set(openSections);
  return (
    <div className="border-b bg-background px-3 flex items-center gap-0.5 overflow-x-auto shrink-0 h-10">
      {SECTIONS.map(({ id, label, icon: Icon }) => {
        const isOpen = openSet.has(id);
        return (
          <button
            key={id}
            onClick={() => onToggle(id)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              isOpen
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
