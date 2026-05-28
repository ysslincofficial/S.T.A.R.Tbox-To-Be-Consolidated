import React from "react";
import { X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function DraggableWindow({
  title,
  children,
  onClose,
  onClick,
  isSelected,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
  onClose: () => void;
  onClick: () => void;
  isSelected?: boolean;
}) {
  return (
    <Card
      className={`mb-4 transition-colors cursor-pointer ${
        isSelected ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/50"
      }`}
      onClick={onClick}
    >
      <CardHeader className="p-3 flex flex-row items-center justify-between border-b bg-muted/30 cursor-grab active:cursor-grabbing">
        <CardTitle className="text-sm font-medium flex-1 truncate mr-2">
          {title}
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-muted-foreground hover:text-foreground"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
        >
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="p-3 text-sm">
        {children}
      </CardContent>
    </Card>
  );
}
