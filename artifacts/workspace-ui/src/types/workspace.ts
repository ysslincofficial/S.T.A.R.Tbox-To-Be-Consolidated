import {
  Lightbulb,
  Plug,
  Globe,
  BarChart3,
  type LucideIcon,
} from "lucide-react";

export type PanelId =
  | "brainstorm"
  | "integrations"
  | "cultural-frameworks"
  | "analyze";

export interface CardDef {
  id: string;
  label: string;
}

export interface PanelConfig {
  id: PanelId;
  label: string;
  Icon: LucideIcon;
  cards: CardDef[];
}

// These are the only panels exposed in the workspace UI. The other profile,
// ecosystem, recommendation, design, and inventory code remains available in
// the application and backend but is intentionally not surfaced here yet.
export const PANELS: PanelConfig[] = [
  {
    id: "brainstorm",
    label: "Brainstorm",
    Icon: Lightbulb,
    cards: [
      { id: "notes", label: "Notes" },
      { id: "file-upload", label: "File Upload" },
    ],
  },
  {
    id: "integrations",
    label: "Integrations",
    Icon: Plug,
    cards: [
      { id: "url-scraper", label: "URL Scraper" },
      { id: "api-keys", label: "API Keys" },
      { id: "database", label: "Database" },
    ],
  },
  {
    id: "cultural-frameworks",
    label: "Cultural Frameworks",
    Icon: Globe,
    cards: [
      { id: "regional", label: "Regional" },
      { id: "industry", label: "Industry" },
      { id: "community", label: "Community" },
      { id: "creative", label: "Creative" },
      { id: "global", label: "Global" },
    ],
  },
  {
    id: "analyze",
    label: "Analyze",
    Icon: BarChart3,
    cards: [{ id: "latest", label: "Latest Analysis" }],
  },
];
