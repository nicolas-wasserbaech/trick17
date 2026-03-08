import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { FileText, Plus, Trash2, LogOut, ChevronRight, Layers, ListChecks, Undo2, Trash, RefreshCw } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";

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
  deleted_at: string | null;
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
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({ open: false, title: "", description: "", onConfirm: () => {} });
  const { user, signOut } = useAuth();
  const { toast } = useToast();

  const fetchAll = async () => {
    const [{ data: pdfData }, { data: fcData }, { data: mcData }] = await Promise.all([
      supabase.from("pdf_sets").select("id, name, created_at, deleted_at").order("created_at", { ascending: false }),
      supabase.from("flashcard_sets").select("id, name, created_at, pdf_set_id, deleted_at").order("created_at", { ascending: false }),
      supabase.from("mc_question_sets").select("id, name, created_at, pdf_set_id, deleted_at").order("created_at", { ascending: false }),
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

  const showConfirm = (title: string, description: string, onConfirm: () => void) => {
    setConfirmDialog({ open: true, title, description, onConfirm });
  };

  // Soft-delete: set deleted_at timestamp
  const handleDeletePdf = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirm("In Papierkorb verschieben?", "Der Foliensatz wird in den Papierkorb verschoben.", async () => {
      await supabase.from("pdf_sets").update({ deleted_at: new Date().toISOString() }).eq("id", id);
      fetchAll();
      if (selected?.pdfSetId === id) onNewUpload();
      toast({ title: "In Papierkorb verschoben", description: "Der Foliensatz kann wiederhergestellt werden." });
    });
  };

  // Restore from trash
  const handleRestorePdf = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await supabase.from("pdf_sets").update({ deleted_at: null }).eq("id", id);
    fetchAll();
    toast({ title: "Wiederhergestellt", description: "Der Foliensatz wurde wiederhergestellt." });
  };

  // Permanent delete
  const handlePermanentDeletePdf = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirm("Endgültig löschen?", "Der Foliensatz wird unwiderruflich entfernt. Diese Aktion kann nicht rückgängig gemacht werden.", async () => {
      await supabase.from("pdf_sets").delete().eq("id", id);
      fetchAll();
      toast({ title: "Endgültig gelöscht", description: "Der Foliensatz wurde unwiderruflich entfernt." });
    });
  };

  const handleDeleteSubSet = (type: "flashcards" | "mc", id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const label = type === "flashcards" ? "Karteikarten-Satz" : "MC-Fragen-Satz";
    showConfirm(`${label} in Papierkorb verschieben?`, `Der ${label} wird in den Papierkorb verschoben.`, async () => {
      const table = type === "flashcards" ? "flashcard_sets" : "mc_question_sets";
      await supabase.from(table).update({ deleted_at: new Date().toISOString() } as any).eq("id", id);
      fetchAll();
      if (selected?.setId === id) onNewUpload();
      toast({ title: "In Papierkorb verschoben" });
    });
  };

  const handleRestoreSubSet = async (type: "flashcards" | "mc", id: string) => {
    const table = type === "flashcards" ? "flashcard_sets" : "mc_question_sets";
    await supabase.from(table).update({ deleted_at: null } as any).eq("id", id);
    fetchAll();
    toast({ title: "Wiederhergestellt" });
  };

  const handlePermanentDeleteSubSet = (type: "flashcards" | "mc", id: string) => {
    const label = type === "flashcards" ? "Karteikarten-Satz" : "MC-Fragen-Satz";
    showConfirm(`${label} endgültig löschen?`, `Der ${label} wird unwiderruflich entfernt.`, async () => {
      const table = type === "flashcards" ? "flashcard_sets" : "mc_question_sets";
      await supabase.from(table).delete().eq("id", id);
      fetchAll();
      toast({ title: "Endgültig gelöscht" });
    });
  };

  const handleEmptyTrash = () => {
    showConfirm("Papierkorb leeren?", "Alle Elemente im Papierkorb werden unwiderruflich gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.", async () => {
      const trashPdfIds = trashedSets.map((s) => s.id);
      const trashFcIds = trashedFcSets.map((s) => s.id);
      const trashMcIds = trashedMcSets.map((s) => s.id);
      await Promise.all([
        ...(trashPdfIds.length ? [supabase.from("pdf_sets").delete().in("id", trashPdfIds)] : []),
        ...(trashFcIds.length ? [supabase.from("flashcard_sets").delete().in("id", trashFcIds)] : []),
        ...(trashMcIds.length ? [supabase.from("mc_question_sets").delete().in("id", trashMcIds)] : []),
      ]);
      fetchAll();
      setTrashOpen(false);
      toast({ title: "Papierkorb geleert", description: "Alle gelöschten Elemente wurden endgültig entfernt." });
    });
  };

  const activeSets = sets.filter((s) => !s.deleted_at);
  const trashedSets = sets.filter((s) => !!s.deleted_at).sort((a, b) => new Date(a.deleted_at!).getTime() - new Date(b.deleted_at!).getTime());
  const trashedFcSets = fcSets.filter((s) => !!s.deleted_at).sort((a, b) => new Date(a.deleted_at!).getTime() - new Date(b.deleted_at!).getTime());
  const trashedMcSets = mcSets.filter((s) => !!s.deleted_at).sort((a, b) => new Date(a.deleted_at!).getTime() - new Date(b.deleted_at!).getTime());
  const totalTrashed = trashedSets.length + trashedFcSets.length + trashedMcSets.length;

  return (
    <>
    <AlertDialog open={confirmDialog.open} onOpenChange={(open) => setConfirmDialog((prev) => ({ ...prev, open }))}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirmDialog.title}</AlertDialogTitle>
          <AlertDialogDescription>{confirmDialog.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
          <AlertDialogAction onClick={() => { confirmDialog.onConfirm(); setConfirmDialog((prev) => ({ ...prev, open: false })); }}>
            Löschen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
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
              {/* Trash button opens dialog */}
              <SidebarMenuItem>
                <SidebarMenuButton onClick={() => setTrashOpen(true)} className="w-full text-muted-foreground">
                  <Trash className="w-4 h-4 shrink-0" />
                  <span className="flex-1 text-left">Papierkorb</span>
                  {totalTrashed > 0 && (
                    <span className="text-xs bg-muted rounded-full px-1.5 py-0.5 shrink-0">
                      {totalTrashed}
                    </span>
                  )}
                </SidebarMenuButton>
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
                  const pdfFcSets = fcSets.filter((s) => s.pdf_set_id === set.id && !s.deleted_at);
                  const pdfMcSets = mcSets.filter((s) => s.pdf_set_id === set.id && !s.deleted_at);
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
                              className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                              title="In Papierkorb verschieben"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </SidebarMenuButton>
                        </CollapsibleTrigger>

                        <CollapsibleContent>
                          <div className="ml-5 border-l border-border pl-2 space-y-0.5 py-1">
                            {/* Flashcard sets */}
                            <span className="text-xs text-muted-foreground font-medium flex items-center gap-1 px-2 py-1">
                              <Layers className="w-3 h-3" /> Karteikarten
                            </span>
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
                                  className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </button>
                            ))}
                            {pdfFcSets.length === 0 && (
                              <button
                                onClick={() => onRegenerate(set.id, "flashcards")}
                                className="w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 text-primary hover:bg-muted/50"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Erstellen</span>
                              </button>
                            )}

                            {/* MC sets */}
                            <span className="text-xs text-muted-foreground font-medium flex items-center gap-1 px-2 py-1 mt-1">
                              <ListChecks className="w-3 h-3" /> MC-Fragen
                            </span>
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
                                  className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </button>
                            ))}
                            {pdfMcSets.length === 0 && (
                              <button
                                onClick={() => onRegenerate(set.id, "mc")}
                                className="w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 text-primary hover:bg-muted/50"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Erstellen</span>
                              </button>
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

        {/* Trash section moved to top */}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-muted-foreground">
          <LogOut className="w-4 h-4 mr-2" />
          <span>Abmelden</span>
        </Button>
      </SidebarFooter>
    </Sidebar>

    <Dialog open={trashOpen} onOpenChange={setTrashOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trash className="w-5 h-5" />
            Papierkorb
          </DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground mb-3">Elemente werden nach 30 Tagen automatisch gelöscht.</p>
        {totalTrashed > 0 && (
          <Button variant="destructive" size="sm" className="w-full mb-3" onClick={handleEmptyTrash}>
            <Trash2 className="w-4 h-4 mr-1.5" />
            Papierkorb leeren ({totalTrashed})
          </Button>
        )}
        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
          {totalTrashed === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">Der Papierkorb ist leer.</p>
          )}

          {/* Trashed PDF sets */}
          {trashedSets.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 px-1">
                <FileText className="w-3.5 h-3.5" /> Foliensätze
              </p>
              {trashedSets.map((set) => {
                const daysAgo = set.deleted_at
                  ? Math.floor((Date.now() - new Date(set.deleted_at).getTime()) / (1000 * 60 * 60 * 24))
                  : 0;
                return (
                  <div key={set.id} className="flex items-center gap-3 px-3 py-2.5 rounded-md border border-border bg-muted/30">
                    <FileText className="w-4 h-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <span className="truncate block text-sm">{set.name}</span>
                      <span className="text-xs text-muted-foreground">
                        gelöscht {daysAgo === 0 ? "heute" : `vor ${daysAgo} Tag${daysAgo !== 1 ? "en" : ""}`}
                      </span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={(e) => handleRestorePdf(set.id, e)} title="Wiederherstellen">
                      <Undo2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive hover:text-destructive" onClick={(e) => handlePermanentDeletePdf(set.id, e)} title="Endgültig löschen">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Trashed flashcard sets */}
          {trashedFcSets.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 px-1">
                <Layers className="w-3.5 h-3.5" /> Karteikarten-Sätze
              </p>
              {trashedFcSets.map((fc) => {
                const parentName = sets.find((s) => s.id === fc.pdf_set_id)?.name ?? "";
                const daysAgo = fc.deleted_at
                  ? Math.floor((Date.now() - new Date(fc.deleted_at).getTime()) / (1000 * 60 * 60 * 24))
                  : 0;
                return (
                  <div key={fc.id} className="flex items-center gap-3 px-3 py-2.5 rounded-md border border-border bg-muted/30">
                    <Layers className="w-4 h-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <span className="truncate block text-sm">{fc.name}</span>
                      <span className="text-xs text-muted-foreground truncate block">
                        {parentName} · gelöscht {daysAgo === 0 ? "heute" : `vor ${daysAgo} Tag${daysAgo !== 1 ? "en" : ""}`}
                      </span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleRestoreSubSet("flashcards", fc.id)} title="Wiederherstellen">
                      <Undo2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive hover:text-destructive" onClick={() => handlePermanentDeleteSubSet("flashcards", fc.id)} title="Endgültig löschen">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Trashed MC sets */}
          {trashedMcSets.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 px-1">
                <ListChecks className="w-3.5 h-3.5" /> MC-Fragen-Sätze
              </p>
              {trashedMcSets.map((mc) => {
                const parentName = sets.find((s) => s.id === mc.pdf_set_id)?.name ?? "";
                const daysAgo = mc.deleted_at
                  ? Math.floor((Date.now() - new Date(mc.deleted_at).getTime()) / (1000 * 60 * 60 * 24))
                  : 0;
                return (
                  <div key={mc.id} className="flex items-center gap-3 px-3 py-2.5 rounded-md border border-border bg-muted/30">
                    <ListChecks className="w-4 h-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <span className="truncate block text-sm">{mc.name}</span>
                      <span className="text-xs text-muted-foreground truncate block">
                        {parentName} · gelöscht {daysAgo === 0 ? "heute" : `vor ${daysAgo} Tag${daysAgo !== 1 ? "en" : ""}`}
                      </span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleRestoreSubSet("mc", mc.id)} title="Wiederherstellen">
                      <Undo2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive hover:text-destructive" onClick={() => handlePermanentDeleteSubSet("mc", mc.id)} title="Endgültig löschen">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
