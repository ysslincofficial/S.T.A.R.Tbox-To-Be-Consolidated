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

export interface PanelConfig {
  id: PanelId;
  label: string;
  Icon: LucideIcon;
}

export const PANELS: PanelConfig[] = [
  { id: "identity", label: "Identity", Icon: User },
  { id: "cultural-frameworks", label: "Cultural Frameworks", Icon: Globe },
  { id: "integrations", label: "Integrations", Icon: Plug },
  { id: "brainstorm", label: "Brainstorm", Icon: Lightbulb },
  { id: "ecosystem", label: "Ecosystem", Icon: Network },
  { id: "recommendations", label: "Recommendations", Icon: BadgeCheck },
  { id: "design", label: "Design", Icon: Palette },
  { id: "inventory", label: "Inventory", Icon: Archive },
];
