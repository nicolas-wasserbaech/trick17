import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as pdfjsLib from "pdfjs-dist";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { AiChat } from "@/components/AiChat";
import trick17Logo from "@/assets/trick17-logo.png";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;

export default function PdfOverview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [pdfName, setPdfName] = useState("");
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slideText, setSlideText] = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load PDF from storage
  useEffect(() => {
    if (!id || !user) return;

    const loadPdf = async () => {
      setLoading(true);
      setError(null);

      try {
        // Get pdf_set info
        const { data: pdfSet, error: fetchErr } = await supabase
          .from("pdf_sets")
          .select("name, pdf_file_path")
          .eq("id", id)
          .single();

        if (fetchErr || !pdfSet) throw new Error("PDF-Set nicht gefunden.");
        setPdfName(pdfSet.name);

        if (!pdfSet.pdf_file_path) {
          setError("Für dieses PDF ist keine Datei gespeichert. Bitte lade es erneut hoch.");
          setLoading(false);
          return;
        }

        // Download PDF from storage
        const { data: fileData, error: dlErr } = await supabase.storage
          .from("pdfs")
          .download(pdfSet.pdf_file_path);

        if (dlErr || !fileData) throw new Error("PDF-Datei konnte nicht geladen werden.");

        const arrayBuffer = await fileData.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        setPdfDoc(doc);
        setTotalPages(doc.numPages);
        setCurrentPage(1);
      } catch (e: any) {
        console.error(e);
        setError(e.message || "Fehler beim Laden der PDF.");
      } finally {
        setLoading(false);
      }
    };

    loadPdf();
  }, [id, user]);

  // Render current page
  const renderPage = useCallback(async (pageNum: number) => {
    if (!pdfDoc || !canvasRef.current || !containerRef.current) return;

    const page = await pdfDoc.getPage(pageNum);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fit to container
    const container = containerRef.current;
    const containerWidth = container.clientWidth - 32; // padding
    const containerHeight = container.clientHeight - 32;

    const viewport = page.getViewport({ scale: 1 });
    const scaleX = containerWidth / viewport.width;
    const scaleY = containerHeight / viewport.height;
    const scale = Math.min(scaleX, scaleY, 2); // cap at 2x

    const scaledViewport = page.getViewport({ scale });
    canvas.width = scaledViewport.width;
    canvas.height = scaledViewport.height;

    await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise;

    // Extract text for chat context
    const content = await page.getTextContent();
    const text = content.items.map((item: any) => item.str).join(" ").trim();
    setSlideText(text);
  }, [pdfDoc]);

  useEffect(() => {
    if (pdfDoc && currentPage > 0) {
      renderPage(currentPage);
    }
  }, [pdfDoc, currentPage, renderPage]);

  // Re-render on resize
  useEffect(() => {
    const handleResize = () => {
      if (pdfDoc && currentPage > 0) renderPage(currentPage);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [pdfDoc, currentPage, renderPage]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        setCurrentPage((p) => Math.min(p + 1, totalPages));
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        setCurrentPage((p) => Math.max(p - 1, 1));
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [totalPages]);

  const chatContext = slideText
    ? `Der Nutzer betrachtet Folie ${currentPage} von ${totalPages} aus "${pdfName}".\n\nFolieninhalt:\n${slideText}`
    : undefined;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="h-16 flex items-center border-b border-border px-4 gap-3 shrink-0 z-50 bg-background">
        <Button variant="ghost" size="icon" onClick={() => navigate("/app")} className="shrink-0">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <img src={trick17Logo} alt="Logo" className="w-8 h-8" />
        <span className="font-display font-semibold text-foreground truncate">{pdfName || "Übersicht"}</span>
        {totalPages > 0 && (
          <span className="text-sm text-muted-foreground ml-auto shrink-0">
            Folie {currentPage} / {totalPages}
          </span>
        )}
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Slide viewer */}
        <div ref={containerRef} className="flex-1 flex flex-col items-center justify-center p-4 overflow-hidden relative">
          {loading && (
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin" />
              <span>PDF wird geladen…</span>
            </div>
          )}

          {error && (
            <div className="text-center space-y-4">
              <p className="text-destructive">{error}</p>
              <Button variant="outline" onClick={() => navigate("/app")}>
                Zurück zur App
              </Button>
            </div>
          )}

          {!loading && !error && pdfDoc && (
            <>
              <canvas
                ref={canvasRef}
                className="rounded-lg shadow-lg max-w-full max-h-full"
              />

              {/* Navigation controls */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-card/90 backdrop-blur-sm border border-border rounded-full px-2 py-1.5 shadow-lg">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm font-medium text-foreground min-w-[4rem] text-center">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* AI Chat */}
      <AiChat context={chatContext} hintTrigger={currentPage} />
    </div>
  );
}
