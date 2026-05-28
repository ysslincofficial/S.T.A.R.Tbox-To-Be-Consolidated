import React from "react";
import { X } from "lucide-react";

interface Props {
  title: string;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
  children: React.ReactNode;
  headerActions?: React.ReactNode;
  width?: number;
}

export function SectionWindow({
  title,
  isSelected,
  onSelect,
  onClose,
  children,
  headerActions,
  width = 360,
}: Props) {
  return (
    <div
      onClick={onSelect}
      style={{ width, minWidth: width, flexShrink: 0 }}
      className={`rounded-lg border bg-card text-card-foreground flex flex-col cursor-pointer transition-all ${
        isSelected
          ? "border-primary ring-1 ring-primary shadow-md"
          : "border-border hover:border-primary/40 shadow-sm"
      }`}
    >
      <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/20 rounded-t-lg shrink-0">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {title}
        </span>
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {headerActions}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="h-5 w-5 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="overflow-y-auto p-3" style={{ maxHeight: 500 }}>
        {children}
      </div>
    </div>
  );
}
