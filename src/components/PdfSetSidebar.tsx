import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { FileText, Plus, Trash2, LogOut } from "lucide-react";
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
import { cn } from "@/lib/utils";

interface PdfSet {
  id: string;
  name: string;
  created_at: string;
}

interface PdfSetSidebarProps {
  selectedSetId: string | null;
  onSelectSet: (id: string) => void;
  onNewUpload: () => void;
  refreshTrigger: number;
}

export function PdfSetSidebar({ selectedSetId, onSelectSet, onNewUpload, refreshTrigger }: PdfSetSidebarProps) {
  const [sets, setSets] = useState<PdfSet[]>([]);
  const { user, signOut } = useAuth();

  const fetchSets = async () => {
    const { data } = await supabase
      .from("pdf_sets")
      .select("id, name, created_at")
      .order("created_at", { ascending: false });
    if (data) setSets(data);
  };

  useEffect(() => {
    if (user) fetchSets();
  }, [user, refreshTrigger]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await supabase.from("pdf_sets").delete().eq("id", id);
    fetchSets();
    if (selectedSetId === id) onNewUpload();
  };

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
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Hochgeladen</SidebarGroupLabel>
          <SidebarGroupContent>
            <ScrollArea className="flex-1">
              <SidebarMenu>
                {sets.map((set) => (
                  <SidebarMenuItem key={set.id}>
                    <SidebarMenuButton
                      onClick={() => onSelectSet(set.id)}
                      className={cn(
                        selectedSetId === set.id && "bg-sidebar-accent text-sidebar-accent-foreground"
                      )}
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span className="truncate flex-1">{set.name}</span>
                      <button
                        onClick={(e) => handleDelete(set.id, e)}
                        className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity ml-auto shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
                {sets.length === 0 && (
                  <p className="text-xs text-muted-foreground px-3 py-2">
                    Noch keine Foliensätze hochgeladen.
                  </p>
                )}
              </SidebarMenu>
            </ScrollArea>
          </SidebarGroupContent>
        </SidebarGroup>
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
