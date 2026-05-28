import React, { useState } from "react";
import { useGetIdentity } from "@workspace/api-client-react";
import { SectionWindow } from "../SectionWindow";
import { DraggableWindow } from "../DraggableWindow";
import { Skeleton } from "@/components/ui/skeleton";
import type { SectionWindowProps } from "../index";

export function IdentityWindow({ isSelected, onSelect, onClose }: SectionWindowProps) {
  const { data: identity, isLoading } = useGetIdentity();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string | null>(null);

  const close = (id: string) => setClosed((p) => new Set([...p, id]));

  return (
    <SectionWindow
      title="Identity"
      isSelected={isSelected}
      onSelect={onSelect}
      onClose={onClose}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : !identity ? (
        <div className="text-sm text-muted-foreground text-center p-4 border border-dashed rounded-md">
          No identity data found. Define your identity profile to guide analysis.
        </div>
      ) : (
        <div className="space-y-3">
          {!closed.has("profile") && (
            <DraggableWindow
              title="Profile"
              onClose={() => close("profile")}
              onClick={() => setSelected("profile")}
              isSelected={selected === "profile"}
            >
              <div className="space-y-1 text-sm">
                <div><span className="text-muted-foreground">Name: </span>{identity.name}</div>
                {identity.role && <div><span className="text-muted-foreground">Role: </span>{identity.role}</div>}
                {identity.sector && <div><span className="text-muted-foreground">Sector: </span>{identity.sector}</div>}
                {identity.region && <div><span className="text-muted-foreground">Region: </span>{identity.region}</div>}
              </div>
            </DraggableWindow>
          )}

          {!closed.has("goals") && identity.goals && identity.goals.length > 0 && (
            <DraggableWindow
              title="Goals"
              onClose={() => close("goals")}
              onClick={() => setSelected("goals")}
              isSelected={selected === "goals"}
            >
              <ul className="list-disc pl-4 space-y-1 text-sm">
                {identity.goals.map((g, i) => <li key={i}>{g}</li>)}
              </ul>
            </DraggableWindow>
          )}

          {!closed.has("strengths") && identity.strengths && identity.strengths.length > 0 && (
            <DraggableWindow
              title="Strengths"
              onClose={() => close("strengths")}
              onClick={() => setSelected("strengths")}
              isSelected={selected === "strengths"}
            >
              <ul className="list-disc pl-4 space-y-1 text-sm">
                {identity.strengths.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </DraggableWindow>
          )}

          {!closed.has("interests") && identity.interests && identity.interests.length > 0 && (
            <DraggableWindow
              title="Interests"
              onClose={() => close("interests")}
              onClick={() => setSelected("interests")}
              isSelected={selected === "interests"}
            >
              <ul className="list-disc pl-4 space-y-1 text-sm">
                {identity.interests.map((item, i) => <li key={i}>{item}</li>)}
              </ul>
            </DraggableWindow>
          )}

          {!closed.has("context") && identity.context && (
            <DraggableWindow
              title="Context"
              onClose={() => close("context")}
              onClick={() => setSelected("context")}
              isSelected={selected === "context"}
            >
              <p className="text-sm text-muted-foreground">{identity.context}</p>
            </DraggableWindow>
          )}
        </div>
      )}
    </SectionWindow>
  );
}
