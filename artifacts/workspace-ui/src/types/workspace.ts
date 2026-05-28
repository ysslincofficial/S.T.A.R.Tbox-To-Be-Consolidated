import {
  User,
  Globe,
  Plug,
  Lightbulb,
  Network,
  BadgeCheck,
  Palette,
  Archive,
  type LucideIcon,
} from "lucide-react";

export type PanelId =
  | "identity"
  | "cultural-frameworks"
  | "integrations"
  | "brainstorm"
  | "ecosystem"
  | "recommendations"
  | "design"
  | "inventory";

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

export const PANELS: PanelConfig[] = [
  {
    id: "identity",
    label: "Identity",
    Icon: User,
    cards: [
      { id: "profile", label: "Profile" },
      { id: "goals", label: "Goals" },
      { id: "strengths", label: "Strengths" },
      { id: "interests", label: "Interests" },
      { id: "region", label: "Region" },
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
    id: "integrations",
    label: "Integrations",
    Icon: Plug,
    cards: [
      { id: "rss", label: "RSS Feeds" },
      { id: "apis", label: "APIs" },
      { id: "databases", label: "Databases" },
      { id: "webhooks", label: "Webhooks" },
      { id: "monitors", label: "Monitors" },
    ],
  },
  {
    id: "brainstorm",
    label: "Brainstorm",
    Icon: Lightbulb,
    cards: [
      { id: "ideas", label: "Ideas" },
      { id: "concepts", label: "Concepts" },
      { id: "actions", label: "Actions" },
      { id: "inspiration", label: "Inspiration" },
      { id: "notes", label: "Notes" },
    ],
  },
  {
    id: "ecosystem",
    label: "Ecosystem",
    Icon: Network,
    cards: [
      { id: "partners", label: "Partners" },
      { id: "funding", label: "Funding" },
      { id: "tools", label: "Tools" },
      { id: "community", label: "Community" },
      { id: "networks", label: "Networks" },
    ],
  },
  {
    id: "recommendations",
    label: "Recommendations",
    Icon: BadgeCheck,
    cards: [
      { id: "high", label: "High Priority" },
      { id: "medium", label: "Medium Priority" },
      { id: "low", label: "Low Priority" },
      { id: "ai", label: "AI Generated" },
      { id: "pending", label: "Pending" },
    ],
  },
  {
    id: "design",
    label: "Design",
    Icon: Palette,
    cards: [
      { id: "colors", label: "Colors" },
      { id: "typography", label: "Typography" },
      { id: "layout", label: "Layout" },
      { id: "components", label: "Components" },
      { id: "brand", label: "Brand" },
    ],
  },
  {
    id: "inventory",
    label: "Inventory",
    Icon: Archive,
    cards: [
      { id: "overview", label: "Overview" },
      { id: "brainstorm", label: "Brainstorm" },
      { id: "integrations", label: "Integrations" },
      { id: "frameworks", label: "Frameworks" },
      { id: "ecosystem", label: "Ecosystem" },
    ],
  },
];
