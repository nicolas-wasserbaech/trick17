import { Layers, ListChecks, FileText, ChevronRight, GripVertical } from "lucide-react";
import { useEffect, useState, useRef, useCallback } from "react";
import { useGuest, GuestPdfSet } from "@/contexts/GuestContext";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { cn } from "@/lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";

export interface SelectedContent {
  pdfSetId: string;
  type: "flashcards" | "mc";
  setId: string;
}

interface GuestSidebarProps {
  selected: SelectedContent | null;
  onSelect: (sel: SelectedContent) => void;
  onNewUpload: () => void;
  onRegenerate: (pdfSetId: string, type: "flashcards" | "mc") => void;
}

export function GuestSidebar({ selected, onSelect, onNewUpload, onRegenerate }: GuestSidebarProps) {
  const { guestData } = useGuest();
  const [expandedPdf, setExpandedPdf] = useState<string | null>(guestData.length > 0 ? guestData[0].id : null);

  useEffect(() => {
    if (guestData.length > 0) {
      setExpandedPdf(guestData[guestData.length - 1].id);
    }
  }, [guestData.length]);

  if (guestData.length === 0) return null;

  const [width, setWidth] = useState(288);
  const isResizing = useRef(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizing.current = true;
    const startX = e.clientX;
    const startWidth = width;

    const onMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return;
      const newWidth = Math.max(200, Math.min(480, startWidth + (e.clientX - startX)));
      setWidth(newWidth);
    };

    const onMouseUp = () => {
      isResizing.current = false;
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }, [width]);

  return (
    <div className="shrink-0 border-r border-border bg-sidebar flex h-full relative" style={{ width }}>
      <div className="flex flex-col flex-1 min-w-0">
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {guestData.map((pdfSet) => (
            <GuestPdfItem
              key={pdfSet.id}
              pdfSet={pdfSet}
              expanded={expandedPdf === pdfSet.id}
              onToggle={() => setExpandedPdf(expandedPdf === pdfSet.id ? null : pdfSet.id)}
              selected={selected}
              onSelect={onSelect}
              onRegenerate={onRegenerate}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

function GuestPdfItem({
  pdfSet,
  expanded,
  onToggle,
  selected,
  onSelect,
  onRegenerate,
}: {
  pdfSet: GuestPdfSet;
  expanded: boolean;
  onToggle: () => void;
  selected: SelectedContent | null;
  onSelect: (sel: SelectedContent) => void;
  onRegenerate: (pdfSetId: string, type: "flashcards" | "mc") => void;
}) {
  return (
    <Collapsible open={expanded} onOpenChange={onToggle}>
      <CollapsibleTrigger asChild>
        <button
          className={cn(
            "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-left hover:bg-sidebar-accent transition-colors",
            expanded && "bg-sidebar-accent"
          )}
        >
          <ChevronRight className={cn("w-3.5 h-3.5 shrink-0 transition-transform", expanded && "rotate-90")} />
          <FileText className="w-4 h-4 shrink-0 text-muted-foreground" />
          <span className="truncate font-medium">{pdfSet.name}</span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="ml-6 pl-2 border-l border-border space-y-0.5 py-1">
          {/* Flashcard sets */}
          {pdfSet.flashcardSets.length > 0 && (
            <div className="space-y-0.5">
              <div className="text-xs text-muted-foreground font-medium px-2 py-1 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Karteikarten
              </div>
              {pdfSet.flashcardSets.map((fcSet) => (
                <button
                  key={fcSet.id}
                  className={cn(
                    "w-full text-left px-2 py-1 rounded text-sm hover:bg-sidebar-accent transition-colors",
                    selected?.setId === fcSet.id && selected?.type === "flashcards" && "bg-primary/10 text-primary font-medium"
                  )}
                  onClick={() => onSelect({ pdfSetId: pdfSet.id, type: "flashcards", setId: fcSet.id })}
                >
                  {fcSet.name}
                </button>
              ))}
            </div>
          )}

          {/* MC question sets */}
          {pdfSet.mcQuestionSets.length > 0 && (
            <div className="space-y-0.5">
              <div className="text-xs text-muted-foreground font-medium px-2 py-1 flex items-center gap-1.5">
                <ListChecks className="w-3.5 h-3.5" />
                MC-Fragen
              </div>
              {pdfSet.mcQuestionSets.map((mcSet) => (
                <button
                  key={mcSet.id}
                  className={cn(
                    "w-full text-left px-2 py-1 rounded text-sm hover:bg-sidebar-accent transition-colors",
                    selected?.setId === mcSet.id && selected?.type === "mc" && "bg-primary/10 text-primary font-medium"
                  )}
                  onClick={() => onSelect({ pdfSetId: pdfSet.id, type: "mc", setId: mcSet.id })}
                >
                  {mcSet.name}
                </button>
              ))}
            </div>
          )}

          {/* Regenerate buttons */}
          <div className="flex gap-1 px-1 pt-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs flex-1 gap-1"
              onClick={() => onRegenerate(pdfSet.id, "flashcards")}
            >
              <Layers className="w-3 h-3" />
              + Karteikarten
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs flex-1 gap-1"
              onClick={() => onRegenerate(pdfSet.id, "mc")}
            >
              <ListChecks className="w-3 h-3" />
              + MC-Fragen
            </Button>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
