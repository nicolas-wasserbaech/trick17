import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { FileText, Plus, Trash2, LogOut, ChevronRight, Layers, ListChecks, Undo2, Trash, FolderPlus, FolderOpen, Pencil, ArrowRight, Loader2, Eye, Settings } from "lucide-react";
import { SettingsDialog } from "./SettingsDialog";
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
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface PdfSet {
  id: string;
  name: string;
  created_at: string;
  deleted_at: string | null;
  folder_id: string | null;
  pdf_file_path: string | null;
}

interface SubSet {
  id: string;
  name: string;
  created_at: string;
  pdf_set_id: string;
  deleted_at: string | null;
}

interface Folder {
  id: string;
  name: string;
  color: string;
  created_at: string;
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
  onRegenerate: (pdfSetId: string, type: "flashcards" | "mc") => void | Promise<void>;
  refreshTrigger: number;
}

const FOLDER_COLORS: { value: string; label: string; bg: string; text: string }[] = [
  { value: "gray", label: "Grau", bg: "bg-zinc-200 dark:bg-zinc-700", text: "text-zinc-800 dark:text-zinc-100" },
  { value: "red", label: "Rot", bg: "bg-red-200 dark:bg-red-900/60", text: "text-red-900 dark:text-red-100" },
  { value: "orange", label: "Orange", bg: "bg-orange-200 dark:bg-orange-900/60", text: "text-orange-900 dark:text-orange-100" },
  { value: "yellow", label: "Gelb", bg: "bg-yellow-200 dark:bg-yellow-900/60", text: "text-yellow-900 dark:text-yellow-100" },
  { value: "green", label: "Grün", bg: "bg-green-200 dark:bg-green-900/60", text: "text-green-900 dark:text-green-100" },
  { value: "blue", label: "Blau", bg: "bg-blue-200 dark:bg-blue-900/60", text: "text-blue-900 dark:text-blue-100" },
  { value: "purple", label: "Lila", bg: "bg-purple-200 dark:bg-purple-900/60", text: "text-purple-900 dark:text-purple-100" },
  { value: "pink", label: "Pink", bg: "bg-pink-200 dark:bg-pink-900/60", text: "text-pink-900 dark:text-pink-100" },
];

function getColorClasses(color: string) {
  return FOLDER_COLORS.find((c) => c.value === color) ?? FOLDER_COLORS[0];
}

export function PdfSetSidebar({ selected, onSelect, onNewUpload, onRegenerate, refreshTrigger }: PdfSetSidebarProps) {
  const [sets, setSets] = useState<PdfSet[]>([]);
  const [fcSets, setFcSets] = useState<SubSet[]>([]);
  const [mcSets, setMcSets] = useState<SubSet[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [expandedPdf, setExpandedPdf] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [trashOpen, setTrashOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [folderName, setFolderName] = useState("");
  const [folderColor, setFolderColor] = useState("gray");
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [movingPdfId, setMovingPdfId] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({ open: false, title: "", description: "", onConfirm: () => {} });
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const fetchAll = async () => {
    const [{ data: pdfData }, { data: fcData }, { data: mcData }, { data: folderData }] = await Promise.all([
      supabase.from("pdf_sets").select("id, name, created_at, deleted_at, folder_id, pdf_file_path").order("created_at", { ascending: false }),
      supabase.from("flashcard_sets").select("id, name, created_at, pdf_set_id, deleted_at").order("created_at", { ascending: false }),
      supabase.from("mc_question_sets").select("id, name, created_at, pdf_set_id, deleted_at").order("created_at", { ascending: false }),
      supabase.from("folders").select("*").order("created_at", { ascending: true }),
    ]);
    if (pdfData) setSets(pdfData as PdfSet[]);
    if (fcData) setFcSets(fcData as SubSet[]);
    if (mcData) setMcSets(mcData as SubSet[]);
    if (folderData) setFolders(folderData as Folder[]);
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

  const toggleFolder = (folderId: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  };

  // Folder CRUD
  const openCreateFolder = () => {
    setEditingFolder(null);
    setFolderName("");
    setFolderColor("gray");
    setFolderDialogOpen(true);
  };

  const openEditFolder = (folder: Folder, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingFolder(folder);
    setFolderName(folder.name);
    setFolderColor(folder.color);
    setFolderDialogOpen(true);
  };

  const handleSaveFolder = async () => {
    if (!folderName.trim()) return;
    if (editingFolder) {
      await supabase.from("folders").update({ name: folderName.trim(), color: folderColor }).eq("id", editingFolder.id);
    } else {
      await supabase.from("folders").insert({ name: folderName.trim(), color: folderColor, user_id: user!.id });
    }
    setFolderDialogOpen(false);
    fetchAll();
  };

  const handleDeleteFolder = (folderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const folderSets = sets.filter((s) => s.folder_id === folderId && !s.deleted_at);
    const msg = folderSets.length > 0
      ? `Der Ordner und ${folderSets.length} enthaltene${folderSets.length === 1 ? "r" : ""} Foliensatz${folderSets.length !== 1 ? "̈e" : ""} werden in den Papierkorb verschoben.`
      : "Der leere Ordner wird in den Papierkorb verschoben.";
    showConfirm("Ordner in Papierkorb verschieben?", msg, async () => {
      const now = new Date().toISOString();
      // Soft-delete all PDFs in this folder
      if (folderSets.length > 0) {
        await supabase.from("pdf_sets").update({ deleted_at: now }).in("id", folderSets.map((s) => s.id));
      }
      // Soft-delete the folder itself
      await supabase.from("folders").update({ deleted_at: now }).eq("id", folderId);
      fetchAll();
      // Clear selection if any of the folder's PDFs were selected
      if (selected && folderSets.some((s) => s.id === selected.pdfSetId)) onNewUpload();
      toast({ title: "Ordner in Papierkorb verschoben" });
    });
  };

  const handleRestoreFolder = async (folderId: string) => {
    // Restore folder and all its PDFs
    const folderSets = sets.filter((s) => s.folder_id === folderId && !!s.deleted_at);
    if (folderSets.length > 0) {
      await supabase.from("pdf_sets").update({ deleted_at: null }).in("id", folderSets.map((s) => s.id));
    }
    await supabase.from("folders").update({ deleted_at: null }).eq("id", folderId);
    fetchAll();
    toast({ title: "Ordner wiederhergestellt" });
  };

  const handlePermanentDeleteFolder = (folderId: string) => {
    const folderSets = sets.filter((s) => s.folder_id === folderId);
    showConfirm("Ordner endgültig löschen?", "Der Ordner und alle enthaltenen Foliensätze werden unwiderruflich entfernt.", async () => {
      // Delete PDF files from storage
      const filePaths = folderSets.map((s) => s.pdf_file_path).filter((p): p is string => !!p);
      if (filePaths.length > 0) {
        await supabase.storage.from("pdfs").remove(filePaths);
      }
      // Delete PDFs (cascade will delete flashcards/mc)
      if (folderSets.length > 0) {
        await supabase.from("pdf_sets").delete().in("id", folderSets.map((s) => s.id));
      }
      await supabase.from("folders").delete().eq("id", folderId);
      fetchAll();
      toast({ title: "Ordner endgültig gelöscht" });
    });
  };

  // Move PDF to folder
  const openMoveDialog = (pdfId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMovingPdfId(pdfId);
    setMoveDialogOpen(true);
  };

  const handleMovePdf = async (folderId: string | null) => {
    if (!movingPdfId) return;
    await supabase.from("pdf_sets").update({ folder_id: folderId }).eq("id", movingPdfId);
    setMoveDialogOpen(false);
    setMovingPdfId(null);
    fetchAll();
  };

  // Soft-delete
  const handleDeletePdf = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirm("In Papierkorb verschieben?", "Der Foliensatz wird in den Papierkorb verschoben.", async () => {
      await supabase.from("pdf_sets").update({ deleted_at: new Date().toISOString() }).eq("id", id);
      fetchAll();
      if (selected?.pdfSetId === id) onNewUpload();
      toast({ title: "In Papierkorb verschoben" });
    });
  };

  const handleRestorePdf = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await supabase.from("pdf_sets").update({ deleted_at: null }).eq("id", id);
    fetchAll();
    toast({ title: "Wiederhergestellt" });
  };

  const handlePermanentDeletePdf = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    showConfirm("Endgültig löschen?", "Der Foliensatz wird unwiderruflich entfernt.", async () => {
      // Delete PDF file from storage if it exists
      const pdfSet = sets.find((s) => s.id === id);
      if (pdfSet && (pdfSet as any).pdf_file_path) {
        await supabase.storage.from("pdfs").remove([(pdfSet as any).pdf_file_path]);
      }
      await supabase.from("pdf_sets").delete().eq("id", id);
      fetchAll();
      toast({ title: "Endgültig gelöscht" });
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
    showConfirm("Papierkorb leeren?", "Alle Elemente im Papierkorb werden unwiderruflich gelöscht.", async () => {
      // Delete PDF files from storage
      const filePaths = trashedSets
        .map((s) => s.pdf_file_path)
        .filter((p): p is string => !!p);
      if (filePaths.length > 0) {
        await supabase.storage.from("pdfs").remove(filePaths);
      }

      const trashPdfIds = trashedSets.map((s) => s.id);
      const trashFcIds = trashedFcSets.map((s) => s.id);
      const trashMcIds = trashedMcSets.map((s) => s.id);
      const trashFolderIds = trashedFolders.map((f) => f.id);
      await Promise.all([
        ...(trashPdfIds.length ? [supabase.from("pdf_sets").delete().in("id", trashPdfIds)] : []),
        ...(trashFcIds.length ? [supabase.from("flashcard_sets").delete().in("id", trashFcIds)] : []),
        ...(trashMcIds.length ? [supabase.from("mc_question_sets").delete().in("id", trashMcIds)] : []),
        ...(trashFolderIds.length ? [supabase.from("folders").delete().in("id", trashFolderIds)] : []),
      ]);
      fetchAll();
      setTrashOpen(false);
      toast({ title: "Papierkorb geleert" });
    });
  };

  const activeSets = sets.filter((s) => !s.deleted_at).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const trashedSets = sets.filter((s) => !!s.deleted_at);
  const trashedFcSets = fcSets.filter((s) => !!s.deleted_at);
  const trashedMcSets = mcSets.filter((s) => !!s.deleted_at);
  const trashedFolders = folders.filter((f) => !!f.deleted_at);
  const totalTrashed = trashedSets.length + trashedFcSets.length + trashedMcSets.length + trashedFolders.length;

  const sortedFolders = [...folders].filter((f) => !f.deleted_at).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const unfolderedSets = activeSets.filter((s) => !s.folder_id);

  // Drag & drop state
  const [draggedPdfId, setDraggedPdfId] = useState<string | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [dragOverRoot, setDragOverRoot] = useState(false);

  // Rename state
  const [renamingPdfId, setRenamingPdfId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renamingSubSetId, setRenamingSubSetId] = useState<string | null>(null);
  const [renameSubSetValue, setRenameSubSetValue] = useState("");
  const [renameSubSetType, setRenameSubSetType] = useState<"flashcards" | "mc">("flashcards");

  // Generating state: tracks which pdf+type is currently being created
  const [generating, setGenerating] = useState<string | null>(null);

  const handleCreate = async (pdfSetId: string, type: "flashcards" | "mc") => {
    const key = `${pdfSetId}-${type}`;
    setGenerating(key);
    try {
      await onRegenerate(pdfSetId, type);
    } finally {
      setGenerating(null);
    }
  };

  const startRename = (set: PdfSet, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingPdfId(set.id);
    setRenameValue(set.name);
  };

  const handleRename = async () => {
    if (!renamingPdfId || !renameValue.trim()) {
      setRenamingPdfId(null);
      return;
    }
    await supabase.from("pdf_sets").update({ name: renameValue.trim() }).eq("id", renamingPdfId);
    setRenamingPdfId(null);
    fetchAll();
    toast({ title: "Umbenannt" });
  };

  const startRenameSubSet = (type: "flashcards" | "mc", subSet: SubSet, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingSubSetId(subSet.id);
    setRenameSubSetValue(subSet.name);
    setRenameSubSetType(type);
  };

  const handleRenameSubSet = async () => {
    if (!renamingSubSetId || !renameSubSetValue.trim()) {
      setRenamingSubSetId(null);
      return;
    }
    const table = renameSubSetType === "flashcards" ? "flashcard_sets" : "mc_question_sets";
    await supabase.from(table).update({ name: renameSubSetValue.trim() } as any).eq("id", renamingSubSetId);
    setRenamingSubSetId(null);
    fetchAll();
    toast({ title: "Umbenannt" });
  };

  const handleDragStart = (e: React.DragEvent, pdfId: string) => {
    e.dataTransfer.setData("text/plain", pdfId);
    e.dataTransfer.effectAllowed = "move";
    setDraggedPdfId(pdfId);
  };

  const handleDragEnd = () => {
    setDraggedPdfId(null);
    setDragOverFolderId(null);
    setDragOverRoot(false);
  };

  const handleDropOnFolder = async (e: React.DragEvent, folderId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const pdfId = e.dataTransfer.getData("text/plain");
    if (pdfId) {
      await supabase.from("pdf_sets").update({ folder_id: folderId }).eq("id", pdfId);
      fetchAll();
      toast({ title: "Verschoben" });
    }
    setDragOverFolderId(null);
    setDraggedPdfId(null);
  };

  const handleDropOnRoot = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const pdfId = e.dataTransfer.getData("text/plain");
    if (pdfId) {
      await supabase.from("pdf_sets").update({ folder_id: null }).eq("id", pdfId);
      fetchAll();
      toast({ title: "Aus Ordner entfernt" });
    }
    setDragOverRoot(false);
    setDraggedPdfId(null);
  };

  // Render a single PDF item
  const renderPdfItem = (set: PdfSet) => {
    const pdfFcSets = fcSets.filter((s) => s.pdf_set_id === set.id && !s.deleted_at);
    const pdfMcSets = mcSets.filter((s) => s.pdf_set_id === set.id && !s.deleted_at);
    const isExpanded = expandedPdf === set.id;

    const isRenaming = renamingPdfId === set.id;

    return (
      <SidebarMenuItem key={set.id}>
        <Collapsible open={isExpanded} onOpenChange={(o) => setExpandedPdf(o ? set.id : null)}>
          <div
            className="flex items-center"
            draggable={!isRenaming}
            onDragStart={(e) => handleDragStart(e, set.id)}
            onDragEnd={handleDragEnd}
          >
            {isRenaming ? (
              <div className="flex-1 flex items-center gap-1 px-2 py-1">
                <Input
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRename();
                    if (e.key === "Escape") setRenamingPdfId(null);
                  }}
                  onBlur={handleRename}
                  autoFocus
                  className="h-7 text-xs"
                />
              </div>
            ) : (
              <>
                <CollapsibleTrigger asChild className="min-w-0 overflow-hidden">
                  <SidebarMenuButton className="flex-1 min-w-0">
                    <ChevronRight className={cn("w-3.5 h-3.5 shrink-0 transition-transform", isExpanded && "rotate-90")} />
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="truncate min-w-0">{set.name.length > 30 ? set.name.slice(0, 30) + "…" : set.name}</span>
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <div className="flex items-center gap-0.5 shrink-0 pr-2">
                  <button
                    onClick={(e) => startRename(set, e)}
                    className="text-muted-foreground hover:text-foreground transition-colors p-0.5"
                    title="Umbenennen"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeletePdf(set.id, e); }}
                    className="text-muted-foreground hover:text-destructive transition-colors p-0.5"
                    title="In Papierkorb verschieben"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>

          <CollapsibleContent>
            <div className="ml-5 border-l border-border pl-2 space-y-0.5 py-1">
              <span className="text-xs text-muted-foreground font-medium flex items-center gap-1 px-2 py-1">
                <Layers className="w-3 h-3" /> Karteikarten
              </span>
              {pdfFcSets.map((fc) => (
                renamingSubSetId === fc.id ? (
                  <div key={fc.id} className="px-2 py-1">
                    <Input
                      value={renameSubSetValue}
                      onChange={(e) => setRenameSubSetValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRenameSubSet();
                        if (e.key === "Escape") setRenamingSubSetId(null);
                      }}
                      onBlur={handleRenameSubSet}
                      autoFocus
                      className="h-6 text-xs"
                    />
                  </div>
                ) : (
                <div
                  key={fc.id}
                  onClick={() => onSelect({ pdfSetId: set.id, type: "flashcards", setId: fc.id })}
                  className={cn(
                    "w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 cursor-pointer hover:bg-muted/50",
                    selected?.setId === fc.id && "bg-sidebar-accent text-sidebar-accent-foreground"
                  )}
                >
                  <span className="truncate flex-1">{fc.name}</span>
                  <button
                    onClick={(e) => startRenameSubSet("flashcards", fc, e)}
                    className="text-muted-foreground hover:text-foreground transition-colors shrink-0 p-0.5"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteSubSet("flashcards", fc.id, e); }}
                    className="text-muted-foreground hover:text-destructive transition-colors shrink-0 p-0.5"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                )
              ))}
              {pdfFcSets.length === 0 && (
                <button
                  onClick={() => handleCreate(set.id, "flashcards")}
                  disabled={generating === `${set.id}-flashcards`}
                  className="w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 text-primary hover:bg-muted/50 disabled:opacity-50"
                >
                  {generating === `${set.id}-flashcards` ? (
                    <><Loader2 className="w-3 h-3 animate-spin" /><span>Generiere…</span></>
                  ) : (
                    <><Plus className="w-3 h-3" /><span>Erstellen</span></>
                  )}
                </button>
              )}

              <span className="text-xs text-muted-foreground font-medium flex items-center gap-1 px-2 py-1 mt-1">
                <ListChecks className="w-3 h-3" /> MC-Fragen
              </span>
              {pdfMcSets.map((mc) => (
                renamingSubSetId === mc.id ? (
                  <div key={mc.id} className="px-2 py-1">
                    <Input
                      value={renameSubSetValue}
                      onChange={(e) => setRenameSubSetValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRenameSubSet();
                        if (e.key === "Escape") setRenamingSubSetId(null);
                      }}
                      onBlur={handleRenameSubSet}
                      autoFocus
                      className="h-6 text-xs"
                    />
                  </div>
                ) : (
                <div
                  key={mc.id}
                  onClick={() => onSelect({ pdfSetId: set.id, type: "mc", setId: mc.id })}
                  className={cn(
                    "w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 cursor-pointer hover:bg-muted/50",
                    selected?.setId === mc.id && "bg-sidebar-accent text-sidebar-accent-foreground"
                  )}
                >
                  <span className="truncate flex-1">{mc.name}</span>
                  <button
                    onClick={(e) => startRenameSubSet("mc", mc, e)}
                    className="text-muted-foreground hover:text-foreground transition-colors shrink-0 p-0.5"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteSubSet("mc", mc.id, e); }}
                    className="text-muted-foreground hover:text-destructive transition-colors shrink-0 p-0.5"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                )
              ))}
              {pdfMcSets.length === 0 && (
                <button
                  onClick={() => handleCreate(set.id, "mc")}
                  disabled={generating === `${set.id}-mc`}
                  className="w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 text-primary hover:bg-muted/50 disabled:opacity-50"
                >
                  {generating === `${set.id}-mc` ? (
                    <><Loader2 className="w-3 h-3 animate-spin" /><span>Generiere…</span></>
                  ) : (
                    <><Plus className="w-3 h-3" /><span>Erstellen</span></>
                  )}
                </button>
              )}

              {/* Overview mode button */}
              <div className="mt-2 pt-2 border-t border-border">
                <button
                  onClick={() => navigate(`/app/pdf/${set.id}`)}
                  className="w-full text-left text-xs px-2 py-1.5 rounded flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/50"
                >
                  <Eye className="w-3 h-3" />
                  <span>Folien-Übersicht</span>
                </button>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </SidebarMenuItem>
    );
  };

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
            Bestätigen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <Sidebar collapsible="icon">

      <SidebarContent className="flex flex-col overflow-hidden">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={onNewUpload} className="text-primary">
                  <Plus className="w-4 h-4" />
                  <span>Neue PDF</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={openCreateFolder} className="text-primary">
                  <FolderPlus className="w-4 h-4" />
                  <span>Neuer Ordner</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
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

        <SidebarGroup className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <SidebarGroupLabel>Foliensätze</SidebarGroupLabel>
          <SidebarGroupContent className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <ScrollArea className="flex-1">
              <SidebarMenu>
                {/* Folders */}
                {sortedFolders.map((folder) => {
                  const folderSets = activeSets.filter((s) => s.folder_id === folder.id);
                  const isExpanded = expandedFolders.has(folder.id);
                  const colorCls = getColorClasses(folder.color);
                  const isDragOver = dragOverFolderId === folder.id;

                  return (
                    <SidebarMenuItem key={folder.id}>
                      <Collapsible open={isExpanded} onOpenChange={() => toggleFolder(folder.id)}>
                        <div
                          className={cn(
                            "rounded-md mx-1 mb-1 transition-all",
                            colorCls.bg,
                            isDragOver && "ring-2 ring-primary ring-offset-1 scale-[1.02]"
                          )}
                          onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setDragOverFolderId(folder.id); }}
                          onDragLeave={() => setDragOverFolderId(null)}
                          onDrop={(e) => handleDropOnFolder(e, folder.id)}
                        >
                          <div className="flex items-center">
                            <CollapsibleTrigger asChild>
                              <SidebarMenuButton className={cn("flex-1", colorCls.text)}>
                                <ChevronRight className={cn("w-3.5 h-3.5 shrink-0 transition-transform", isExpanded && "rotate-90")} />
                                <FolderOpen className="w-4 h-4 shrink-0" />
                                <span className="truncate flex-1 min-w-0 font-medium">{folder.name}</span>
                                <span className="text-xs opacity-60 shrink-0">{folderSets.length}</span>
                              </SidebarMenuButton>
                            </CollapsibleTrigger>
                            <div className={cn("flex items-center gap-0.5 shrink-0 pr-2", colorCls.text)}>
                              <button
                                onClick={(e) => openEditFolder(folder, e)}
                                className="opacity-60 hover:opacity-100 transition-opacity p-0.5"
                                title="Ordner bearbeiten"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                onClick={(e) => handleDeleteFolder(folder.id, e)}
                                className="opacity-60 hover:opacity-100 transition-opacity p-0.5"
                                title="Ordner löschen"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                        <CollapsibleContent>
                          <div
                            className={cn("rounded-b-md mx-1 mb-1 px-1 pb-1", colorCls.bg, "bg-opacity-50")}
                            onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setDragOverFolderId(folder.id); }}
                            onDragLeave={() => setDragOverFolderId(null)}
                            onDrop={(e) => handleDropOnFolder(e, folder.id)}
                          >
                            {folderSets.length === 0 && !isDragOver && (
                              <p className={cn("text-xs px-3 py-2", colorCls.text, "opacity-60")}>
                                Ordner ist leer
                              </p>
                            )}
                            {isDragOver && folderSets.length === 0 && (
                              <p className={cn("text-xs px-3 py-2 text-primary font-medium")}>
                                Hier ablegen…
                              </p>
                            )}
                            <SidebarMenu>
                              {folderSets.map(renderPdfItem)}
                            </SidebarMenu>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    </SidebarMenuItem>
                  );
                })}

                {/* Unfoldered PDFs - drop zone to remove from folder */}
                <div
                  className={cn(
                    "transition-all rounded-md min-h-[8px]",
                    draggedPdfId && dragOverRoot && "bg-muted ring-2 ring-primary ring-offset-1",
                  )}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDragOverRoot(true);
                  }}
                  onDragLeave={() => setDragOverRoot(false)}
                  onDrop={handleDropOnRoot}
                >
                  {draggedPdfId && dragOverRoot && unfolderedSets.length === 0 && (
                    <p className="text-xs text-primary font-medium px-3 py-2">Hier ablegen…</p>
                  )}
                  {unfolderedSets.map(renderPdfItem)}
                </div>

                {/* Visible drop hint when dragging a foldered PDF */}
                {draggedPdfId && activeSets.find(s => s.id === draggedPdfId)?.folder_id && !dragOverRoot && (
                  <div
                    className="mx-1 mt-1 border-2 border-dashed border-muted-foreground/30 rounded-md px-3 py-2 text-xs text-muted-foreground text-center cursor-default"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      setDragOverRoot(true);
                    }}
                    onDragLeave={() => setDragOverRoot(false)}
                    onDrop={handleDropOnRoot}
                  >
                    Hierhin ziehen, um aus Ordner zu entfernen
                  </div>
                )}

                {activeSets.length === 0 && folders.length === 0 && (
                  <p className="text-xs text-muted-foreground px-3 py-2">
                    Noch keine Foliensätze hochgeladen.
                  </p>
                )}
              </SidebarMenu>
            </ScrollArea>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 space-y-1">
        <Button variant="ghost" size="sm" onClick={() => setSettingsOpen(true)} className="w-full justify-start text-muted-foreground">
          <Settings className="w-4 h-4 mr-2" />
          <span>Einstellungen</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-muted-foreground">
          <LogOut className="w-4 h-4 mr-2" />
          <span>Abmelden</span>
        </Button>
      </SidebarFooter>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </Sidebar>

    {/* Trash Dialog */}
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
          {trashedFolders.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 px-1">
                <FolderOpen className="w-3.5 h-3.5" /> Ordner
              </p>
              {trashedFolders.map((folder) => {
                const folderPdfs = sets.filter((s) => s.folder_id === folder.id);
                const daysAgo = folder.deleted_at ? Math.floor((Date.now() - new Date(folder.deleted_at).getTime()) / (1000 * 60 * 60 * 24)) : 0;
                const colorCls = getColorClasses(folder.color);
                return (
                  <div key={folder.id} className={cn("flex items-center gap-3 px-3 py-2.5 rounded-md border border-border", colorCls.bg)}>
                    <FolderOpen className={cn("w-4 h-4 shrink-0", colorCls.text)} />
                    <div className="flex-1 min-w-0">
                      <span className={cn("truncate block text-sm", colorCls.text)}>{folder.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {folderPdfs.length} Foliensatz{folderPdfs.length !== 1 ? "̈e" : ""} · gelöscht {daysAgo === 0 ? "heute" : `vor ${daysAgo} Tag${daysAgo !== 1 ? "en" : ""}`}
                      </span>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleRestoreFolder(folder.id)} title="Wiederherstellen">
                      <Undo2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive hover:text-destructive" onClick={() => handlePermanentDeleteFolder(folder.id)} title="Endgültig löschen">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
          {trashedSets.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 px-1">
                <FileText className="w-3.5 h-3.5" /> Foliensätze
              </p>
              {trashedSets.map((set) => {
                const daysAgo = set.deleted_at ? Math.floor((Date.now() - new Date(set.deleted_at).getTime()) / (1000 * 60 * 60 * 24)) : 0;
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
          {trashedFcSets.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 px-1">
                <Layers className="w-3.5 h-3.5" /> Karteikarten-Sätze
              </p>
              {trashedFcSets.map((fc) => {
                const parentName = sets.find((s) => s.id === fc.pdf_set_id)?.name ?? "";
                const daysAgo = fc.deleted_at ? Math.floor((Date.now() - new Date(fc.deleted_at).getTime()) / (1000 * 60 * 60 * 24)) : 0;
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
          {trashedMcSets.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 px-1">
                <ListChecks className="w-3.5 h-3.5" /> MC-Fragen-Sätze
              </p>
              {trashedMcSets.map((mc) => {
                const parentName = sets.find((s) => s.id === mc.pdf_set_id)?.name ?? "";
                const daysAgo = mc.deleted_at ? Math.floor((Date.now() - new Date(mc.deleted_at).getTime()) / (1000 * 60 * 60 * 24)) : 0;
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

    {/* Folder Create/Edit Dialog */}
    <Dialog open={folderDialogOpen} onOpenChange={setFolderDialogOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{editingFolder ? "Ordner bearbeiten" : "Neuer Ordner"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="folder-name">Name</Label>
            <Input
              id="folder-name"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              placeholder="z.B. Semester 1"
              onKeyDown={(e) => e.key === "Enter" && handleSaveFolder()}
            />
          </div>
          <div className="space-y-2">
            <Label>Farbe</Label>
            <div className="flex flex-wrap gap-2">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setFolderColor(c.value)}
                  className={cn(
                    "w-8 h-8 rounded-md border-2 transition-all",
                    c.bg,
                    folderColor === c.value ? "border-foreground scale-110" : "border-transparent"
                  )}
                  title={c.label}
                />
              ))}
            </div>
          </div>
          <Button onClick={handleSaveFolder} className="w-full" disabled={!folderName.trim()}>
            {editingFolder ? "Speichern" : "Erstellen"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>

    {/* Move to Folder Dialog */}
    <Dialog open={moveDialogOpen} onOpenChange={setMoveDialogOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>In Ordner verschieben</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <button
            onClick={() => handleMovePdf(null)}
            className="w-full text-left px-3 py-2.5 rounded-md border border-border hover:bg-muted/50 text-sm flex items-center gap-2"
          >
            <FileText className="w-4 h-4 text-muted-foreground" />
            Kein Ordner (Hauptebene)
          </button>
          {sortedFolders.map((folder) => {
            const colorCls = getColorClasses(folder.color);
            return (
              <button
                key={folder.id}
                onClick={() => handleMovePdf(folder.id)}
                className={cn("w-full text-left px-3 py-2.5 rounded-md text-sm flex items-center gap-2", colorCls.bg, colorCls.text)}
              >
                <FolderOpen className="w-4 h-4" />
                {folder.name}
              </button>
            );
          })}
          {folders.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-3">Erstelle zuerst einen Ordner.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
