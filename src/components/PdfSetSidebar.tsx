import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { FileText, Plus, Trash2, LogOut, ChevronRight, Layers, ListChecks, RefreshCw, Undo2, Trash } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarHeader,
  SidebarFooter,
} from "./ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface PdfSet {
  id: string;
  name: string;
  created_at: string;
  deleted_at: string | null;
}

interface SubSet {
  id: string;
  name: string;
  created_at: string;
  pdf_set_id: string;
}

export interface SelectedContent {
  pdfSetId: string;
  type: "flashcards" | "mc";
  setId: string;
}

interface PdfSetSidebarProps {
  selected: SelectedContent | null;
  onSelect: (sel: SelectedContent) => void;
  onNewUpload: () => void;
  onRegenerate: (pdfSetId: string, type: "flashcards" | "mc") => void;
  refreshTrigger: number;
}

export function PdfSetSidebar({ selected, onSelect, onNewUpload, onRegenerate, refreshTrigger }: PdfSetSidebarProps) {
  const [sets, setSets] = useState<PdfSet[]>([]);
  const [fcSets, setFcSets] = useState<SubSet[]>([]);
  const [mcSets, setMcSets] = useState<SubSet[]>([]);
  const [expandedPdf, setExpandedPdf] = useState<string | null>(null);
  const [trashOpen, setTrashOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { toast } = useToast();

  const fetchAll = async () => {
    const [{ data: pdfData }, { data: fcData }, { data: mcData }] = await Promise.all([
      supabase.from("pdf_sets").select("id, name, created_at, deleted_at").order("created_at", { ascending: false }),
      supabase.from("flashcard_sets").select("id, name, created_at, pdf_set_id").order("created_at", { ascending: false }),
      supabase.from("mc_question_sets").select("id, name, created_at, pdf_set_id").order("created_at", { ascending: false }),
    ]);
    if (pdfData) setSets(pdfData as PdfSet[]);
    if (fcData) setFcSets(fcData as SubSet[]);
    if (mcData) setMcSets(mcData as SubSet[]);
  };

  useEffect(() => {
    if (user) fetchAll();
  }, [user, refreshTrigger]);

  useEffect(() => {
    if (selected) setExpandedPdf(selected.pdfSetId);
  }, [selected]);

  // Soft-delete: set deleted_at timestamp
  const handleDeletePdf = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await supabase.from("pdf_sets").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    fetchAll();
    if (selected?.pdfSetId === id) onNewUpload();
    toast({ title: "In Papierkorb verschoben", description: "Der Foliensatz kann wiederhergestellt werden." });
  };

  // Restore from trash
  const handleRestorePdf = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await supabase.from("pdf_sets").update({ deleted_at: null }).eq("id", id);
    fetchAll();
    toast({ title: "Wiederhergestellt", description: "Der Foliensatz wurde wiederhergestellt." });
  };

  // Permanent delete
  const handlePermanentDeletePdf = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await supabase.from("pdf_sets").delete().eq("id", id);
    fetchAll();
    toast({ title: "Endgültig gelöscht", description: "Der Foliensatz wurde unwiderruflich entfernt." });
  };

  const handleDeleteSubSet = async (type: "flashcards" | "mc", id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const table = type === "flashcards" ? "flashcard_sets" : "mc_question_sets";
    await supabase.from(table).delete().eq("id", id);
    fetchAll();
    if (selected?.setId === id) onNewUpload();
  };

  const activeSets = sets.filter((s) => !s.deleted_at);
  const trashedSets = sets.filter((s) => !!s.deleted_at);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary shrink-0" />
          <span className="font-display font-semibold text-sm text-sidebar-foreground truncate">
            Foliensätze
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={onNewUpload} className="text-primary">
                  <Plus className="w-4 h-4" />
                  <span>Neue PDF</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {/* Trash always visible below "Neue PDF" */}
              <SidebarMenuItem>
                <Collapsible open={trashOpen} onOpenChange={setTrashOpen}>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton className="w-full text-muted-foreground">
                      <Trash className="w-4 h-4 shrink-0" />
                      <span className="flex-1 text-left">Papierkorb</span>
                      {trashedSets.length > 0 && (
                        <span className="text-xs bg-muted rounded-full px-1.5 py-0.5 shrink-0">
                          {trashedSets.length}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="ml-5 border-l border-border pl-2 space-y-0.5 py-1">
                      {trashedSets.length === 0 && (
                        <p className="text-xs text-muted-foreground/60 px-2 py-1">Leer</p>
                      )}
                      {trashedSets.map((set) => {
                        const deletedDate = set.deleted_at ? new Date(set.deleted_at) : null;
                        const daysAgo = deletedDate
                          ? Math.floor((Date.now() - deletedDate.getTime()) / (1000 * 60 * 60 * 24))
                          : 0;

                        return (
                          <div
                            key={set.id}
                            className="flex items-center gap-1.5 px-2 py-1.5 rounded text-xs hover:bg-muted/50"
                          >
                            <FileText className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                            <div className="flex-1 min-w-0">
                              <span className="truncate block text-muted-foreground">{set.name}</span>
                              <span className="text-[10px] text-muted-foreground/60">
                                vor {daysAgo === 0 ? "heute" : `${daysAgo} Tag${daysAgo !== 1 ? "en" : ""}`}
                              </span>
                            </div>
                            <button
                              onClick={(e) => handleRestorePdf(set.id, e)}
                              className="hover:text-primary transition-colors shrink-0"
                              title="Wiederherstellen"
                            >
                              <Undo2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => handlePermanentDeletePdf(set.id, e)}
                              className="hover:text-destructive transition-colors shrink-0"
                              title="Endgültig löschen"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Hochgeladen</SidebarGroupLabel>
          <SidebarGroupContent>
            <ScrollArea className="flex-1">
              <SidebarMenu>
                {activeSets.map((set) => {
                  const pdfFcSets = fcSets.filter((s) => s.pdf_set_id === set.id);
                  const pdfMcSets = mcSets.filter((s) => s.pdf_set_id === set.id);
                  const isExpanded = expandedPdf === set.id;

                  return (
                    <SidebarMenuItem key={set.id}>
                      <Collapsible open={isExpanded} onOpenChange={(o) => setExpandedPdf(o ? set.id : null)}>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton className="group">
                            <ChevronRight className={cn("w-3.5 h-3.5 shrink-0 transition-transform", isExpanded && "rotate-90")} />
                            <FileText className="w-4 h-4 shrink-0" />
                            <span className="truncate flex-1">{set.name}</span>
                            <button
                              onClick={(e) => handleDeletePdf(set.id, e)}
                              className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity shrink-0"
                              title="In Papierkorb verschieben"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </SidebarMenuButton>
                        </CollapsibleTrigger>

                        <CollapsibleContent>
                          <div className="ml-5 border-l border-border pl-2 space-y-0.5 py-1">
                            {/* Flashcard sets */}
                            <div className="flex items-center justify-between px-2 py-1">
                              <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                                <Layers className="w-3 h-3" /> Karteikarten
                              </span>
                              <button
                                onClick={() => onRegenerate(set.id, "flashcards")}
                                className="text-muted-foreground hover:text-primary"
                                title="Neue Karteikarten generieren"
                              >
                                <RefreshCw className="w-3 h-3" />
                              </button>
                            </div>
                            {pdfFcSets.map((fc) => (
                              <button
                                key={fc.id}
                                onClick={() => onSelect({ pdfSetId: set.id, type: "flashcards", setId: fc.id })}
                                className={cn(
                                  "w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 group/item hover:bg-muted/50",
                                  selected?.setId === fc.id && "bg-sidebar-accent text-sidebar-accent-foreground"
                                )}
                              >
                                <span className="truncate flex-1">{fc.name}</span>
                                <button
                                  onClick={(e) => handleDeleteSubSet("flashcards", fc.id, e)}
                                  className="opacity-0 group-hover/item:opacity-100 hover:text-destructive shrink-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </button>
                            ))}
                            {pdfFcSets.length === 0 && (
                              <p className="text-xs text-muted-foreground/60 px-2 py-1">Keine</p>
                            )}

                            {/* MC sets */}
                            <div className="flex items-center justify-between px-2 py-1 mt-1">
                              <span className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                                <ListChecks className="w-3 h-3" /> MC-Fragen
                              </span>
                              <button
                                onClick={() => onRegenerate(set.id, "mc")}
                                className="text-muted-foreground hover:text-primary"
                                title="Neue MC-Fragen generieren"
                              >
                                <RefreshCw className="w-3 h-3" />
                              </button>
                            </div>
                            {pdfMcSets.map((mc) => (
                              <button
                                key={mc.id}
                                onClick={() => onSelect({ pdfSetId: set.id, type: "mc", setId: mc.id })}
                                className={cn(
                                  "w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 group/item hover:bg-muted/50",
                                  selected?.setId === mc.id && "bg-sidebar-accent text-sidebar-accent-foreground"
                                )}
                              >
                                <span className="truncate flex-1">{mc.name}</span>
                                <button
                                  onClick={(e) => handleDeleteSubSet("mc", mc.id, e)}
                                  className="opacity-0 group-hover/item:opacity-100 hover:text-destructive shrink-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </button>
                            ))}
                            {pdfMcSets.length === 0 && (
                              <p className="text-xs text-muted-foreground/60 px-2 py-1">Keine</p>
                            )}
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    </SidebarMenuItem>
                  );
                })}
                {activeSets.length === 0 && (
                  <p className="text-xs text-muted-foreground px-3 py-2">
                    Noch keine Foliensätze hochgeladen.
                  </p>
                )}
              </SidebarMenu>
            </ScrollArea>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Trash section */}
        {trashedSets.length > 0 && (
          <SidebarGroup>
            <SidebarGroupContent>
              <Collapsible open={trashOpen} onOpenChange={setTrashOpen}>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton className="w-full text-muted-foreground">
                    <ChevronRight className={cn("w-3.5 h-3.5 shrink-0 transition-transform", trashOpen && "rotate-90")} />
                    <Trash className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-left">Papierkorb</span>
                    <span className="text-xs bg-muted rounded-full px-1.5 py-0.5 shrink-0">
                      {trashedSets.length}
                    </span>
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="ml-5 border-l border-border pl-2 space-y-0.5 py-1">
                    {trashedSets.map((set) => {
                      const deletedDate = set.deleted_at ? new Date(set.deleted_at) : null;
                      const daysAgo = deletedDate
                        ? Math.floor((Date.now() - deletedDate.getTime()) / (1000 * 60 * 60 * 24))
                        : 0;

                      return (
                        <div
                          key={set.id}
                          className="flex items-center gap-1.5 px-2 py-1.5 rounded text-xs group/trash hover:bg-muted/50"
                        >
                          <FileText className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                          <div className="flex-1 min-w-0">
                            <span className="truncate block text-muted-foreground">{set.name}</span>
                            <span className="text-[10px] text-muted-foreground/60">
                              vor {daysAgo === 0 ? "heute" : `${daysAgo} Tag${daysAgo !== 1 ? "en" : ""}`}
                            </span>
                          </div>
                          <button
                            onClick={(e) => handleRestorePdf(set.id, e)}
                            className="opacity-0 group-hover/trash:opacity-100 hover:text-primary transition-opacity shrink-0"
                            title="Wiederherstellen"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => handlePermanentDeletePdf(set.id, e)}
                            className="opacity-0 group-hover/trash:opacity-100 hover:text-destructive transition-opacity shrink-0"
                            title="Endgültig löschen"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-muted-foreground">
          <LogOut className="w-4 h-4 mr-2" />
          <span>Abmelden</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
