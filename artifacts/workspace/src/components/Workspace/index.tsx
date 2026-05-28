import React, { useState } from "react";
import { Toolbar } from "./Toolbar";
import { SectionNav } from "./SectionNav";
import { SectionWindow } from "./SectionWindow";
import { IdentityWindow } from "./windows/IdentityWindow";
import { FrameworkWindow } from "./windows/FrameworkWindow";
import { IntegrationsWindow } from "./windows/IntegrationsWindow";
import { BrainstormWindow } from "./windows/BrainstormWindow";
import { SynthesizeWindow } from "./windows/SynthesizeWindow";
import { OptimizationWindow } from "./windows/OptimizationWindow";
import { EcosystemWindow } from "./windows/EcosystemWindow";
import { RecommendationsWindow } from "./windows/RecommendationsWindow";
import { MarketplaceWindow } from "./windows/MarketplaceWindow";
import { InventoryWindow } from "./windows/InventoryWindow";

export type SectionId =
  | "identity"
  | "framework"
  | "integrations"
  | "brainstorm"
  | "synthesize"
  | "optimization"
  | "ecosystem"
  | "recommendations"
  | "marketplace"
  | "inventory";

export interface SectionWindowProps {
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}

const WINDOW_COMPONENTS: Record<SectionId, React.ComponentType<SectionWindowProps>> = {
  identity: IdentityWindow,
  framework: FrameworkWindow,
  integrations: IntegrationsWindow,
  brainstorm: BrainstormWindow,
  synthesize: SynthesizeWindow,
  optimization: OptimizationWindow,
  ecosystem: EcosystemWindow,
  recommendations: RecommendationsWindow,
  marketplace: MarketplaceWindow,
  inventory: InventoryWindow,
};

const DEFAULT_OPEN: SectionId[] = ["identity", "framework", "integrations"];

export function Workspace() {
  const [openSections, setOpenSections] = useState<SectionId[]>(DEFAULT_OPEN);
  const [selectedSection, setSelectedSection] = useState<SectionId | null>("identity");

  const toggleSection = (id: SectionId) => {
    setOpenSections((prev) => {
      if (prev.includes(id)) {
        if (selectedSection === id) setSelectedSection(null);
        return prev.filter((s) => s !== id);
      }
      setSelectedSection(id);
      return [...prev, id];
    });
  };

  const closeSection = (id: SectionId) => {
    setOpenSections((prev) => prev.filter((s) => s !== id));
    if (selectedSection === id) setSelectedSection(null);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-background overflow-hidden text-foreground">
      <Toolbar />
      <SectionNav openSections={openSections} onToggle={toggleSection} />
      <div className="flex-1 overflow-auto p-4 bg-muted/30">
        {openSections.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-muted-foreground">
              Click a section above to open it in your workspace.
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap gap-4 items-start">
            {openSections.map((id) => {
              const Win = WINDOW_COMPONENTS[id];
              return (
                <Win
                  key={id}
                  isSelected={selectedSection === id}
                  onSelect={() => setSelectedSection(id)}
                  onClose={() => closeSection(id)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
