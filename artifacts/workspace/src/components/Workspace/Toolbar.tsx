import React, { useState, useRef, useEffect } from "react";
import { Search, MapPin, Play, X } from "lucide-react";
import { useRunAiAnalysis } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface SearchResult {
  id: string;
  title: string;
  type: string;
}

export function Toolbar() {
  const { toast } = useToast();
  const runAnalysis = useRunAiAnalysis();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setSearchQuery("");
      setSearchResults([]);
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    if (searchOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [searchOpen]);

  useEffect(() => {
    if (searchQuery.length < 3) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const base = import.meta.env.BASE_URL.replace(/\/$/, "");
        const res = await fetch(
          `${base}/api/search?q=${encodeURIComponent(searchQuery)}&limit=10`
        );
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSubmit = () => {
    runAnalysis.mutate(undefined, {
      onSuccess: () => {
        toast({
          title: "Analysis Started",
          description: "AI analysis is running in the background.",
        });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to start analysis.",
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="h-14 border-b bg-background flex items-center justify-between px-4 shrink-0 relative z-10">
      <div className="flex items-center gap-2.5">
        <h1 className="font-semibold text-sm tracking-tight">Your Workspace</h1>
        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.7)]" />
      </div>

      <div className="flex items-center gap-2">
        <button className="flex items-center gap-1.5 h-8 px-3 rounded-md border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
          <MapPin className="h-3.5 w-3.5" />
          Set location
        </button>

        <div ref={searchRef} className="relative">
          <button
            onClick={() => setSearchOpen((v) => !v)}
            className="flex items-center gap-1.5 h-8 px-3 rounded-md border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Search className="h-3.5 w-3.5" />
            Search
          </button>

          {searchOpen && (
            <div className="absolute top-10 right-0 w-80 bg-popover border border-border rounded-lg shadow-lg overflow-hidden z-50">
              <div className="flex items-center gap-2 px-3 py-2 border-b">
                <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                <input
                  ref={inputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search workspace..."
                  className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {isSearching ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    Searching...
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="p-1">
                    {searchResults.map((r) => (
                      <div
                        key={r.id}
                        className="px-3 py-2 rounded-md hover:bg-muted cursor-pointer"
                      >
                        <div className="text-sm font-medium">{r.title}</div>
                        <div className="text-xs text-muted-foreground uppercase">
                          {r.type}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : searchQuery.length >= 3 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    No results found.
                  </div>
                ) : (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    Type at least 3 characters.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={handleSubmit}
          disabled={runAnalysis.isPending}
          className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
        >
          {runAnalysis.isPending ? (
            <span className="animate-pulse">Running...</span>
          ) : (
            <>
              Submit
              <Play className="h-3 w-3 fill-current" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
