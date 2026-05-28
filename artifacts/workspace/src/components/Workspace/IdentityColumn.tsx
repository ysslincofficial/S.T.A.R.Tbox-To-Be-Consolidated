import React, { useState } from "react";
import { useGetIdentity } from "@workspace/api-client-react";
import { DraggableWindow } from "./DraggableWindow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Settings2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function IdentityColumn() {
  const { data: identity, isLoading } = useGetIdentity();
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

  return (
    <div className="flex flex-col h-full border-r bg-muted/10">
      <div className="p-3 border-b bg-background flex items-center justify-between shrink-0">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Identity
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
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : !identity ? (
          <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
            Define your identity to guide analysis.
          </div>
        ) : (
          <div className="space-y-4">
            {!closedWindows.has("basic") && (
              <DraggableWindow
                title="Profile"
                onClose={() => handleClose("basic")}
                onClick={() => handleSelect("basic")}
                isSelected={selectedWindow === "basic"}
              >
                <div className="space-y-2">
                  <div><span className="text-muted-foreground">Name:</span> {identity.name}</div>
                  {identity.role && <div><span className="text-muted-foreground">Role:</span> {identity.role}</div>}
                  {identity.sector && <div><span className="text-muted-foreground">Sector:</span> {identity.sector}</div>}
                  {identity.region && <div><span className="text-muted-foreground">Region:</span> {identity.region}</div>}
                </div>
              </DraggableWindow>
            )}

            {!closedWindows.has("goals") && identity.goals && identity.goals.length > 0 && (
              <DraggableWindow
                title="Goals"
                onClose={() => handleClose("goals")}
                onClick={() => handleSelect("goals")}
                isSelected={selectedWindow === "goals"}
              >
                <ul className="list-disc pl-4 space-y-1">
                  {identity.goals.map((goal, i) => <li key={i}>{goal}</li>)}
                </ul>
              </DraggableWindow>
            )}

            {!closedWindows.has("strengths") && identity.strengths && identity.strengths.length > 0 && (
              <DraggableWindow
                title="Strengths"
                onClose={() => handleClose("strengths")}
                onClick={() => handleSelect("strengths")}
                isSelected={selectedWindow === "strengths"}
              >
                <ul className="list-disc pl-4 space-y-1">
                  {identity.strengths.map((str, i) => <li key={i}>{str}</li>)}
                </ul>
              </DraggableWindow>
            )}

            {!closedWindows.has("interests") && identity.interests && identity.interests.length > 0 && (
              <DraggableWindow
                title="Interests"
                onClose={() => handleClose("interests")}
                onClick={() => handleSelect("interests")}
                isSelected={selectedWindow === "interests"}
              >
                <ul className="list-disc pl-4 space-y-1">
                  {identity.interests.map((int, i) => <li key={i}>{int}</li>)}
                </ul>
              </DraggableWindow>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
