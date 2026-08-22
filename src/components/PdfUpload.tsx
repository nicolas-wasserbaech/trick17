import { useCallback, useState, useRef } from "react";
import { Input } from "./ui/input";
import { Upload, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import * as pdfjsLib from "pdfjs-dist";
import { Progress } from "./ui/progress";
import { Checkbox } from "./ui/checkbox";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { ScrollArea } from "./ui/scroll-area";
import { SlideData } from "@/lib/pdf-parser";
import { extractDocumentSections, getFileKind, stripExtension, unitLabel, ACCEPTED_EXTENSIONS, SupportedKind } from "@/lib/doc-parser";

export interface GenerateOptions {
  flashcards: boolean;
  mcQuestions: boolean;
  customPrompt: string;
  excludedSlides: number[];
  customName: string;
}

interface PdfUploadProps {
  onFileSelected: (file: File, options: GenerateOptions, slides: SlideData[]) => void;
  isProcessing: boolean;
  progressPercent: number;
  progressLabel: string;
}

export function PdfUpload({ onFileSelected, isProcessing, progressPercent, progressLabel }: PdfUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [generateFlashcards, setGenerateFlashcards] = useState(true);
  const [generateMc, setGenerateMc] = useState(true);
  const [customPrompt, setCustomPrompt] = useState("");
  const [customName, setCustomName] = useState("");
  const [slides, setSlides] = useState<SlideData[]>([]);
  const [excludedSlides, setExcludedSlides] = useState<Set<number>>(new Set());
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({});
  const [isExtracting, setIsExtracting] = useState(false);
  const [showSlides, setShowSlides] = useState(false);
  const [kind, setKind] = useState<SupportedKind>("pdf");
  const [unsupported, setUnsupported] = useState(false);
  const label = unitLabel(kind);

  const handleFile = useCallback(async (file: File) => {
    const fileKind = getFileKind(file);
    if (!fileKind) {
      setUnsupported(true);
      return;
    }
    setUnsupported(false);
    setKind(fileKind);
    setSelectedFile(file);
    setCustomName(stripExtension(file.name));
    setIsExtracting(true);
    setThumbnails({});
    try {
      const { slides: extracted } = await extractDocumentSections(file);
      setSlides(extracted);
      setExcludedSlides(new Set());

      if (fileKind !== "pdf") return;

      // Generate thumbnails (PDF only)
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const thumbs: Record<number, string> = {};
      for (const slide of extracted) {
        try {
          const page = await pdf.getPage(slide.slideNumber);
          const viewport = page.getViewport({ scale: 0.3 });
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext("2d")!;
          await page.render({ canvasContext: ctx, viewport }).promise;
          thumbs[slide.slideNumber] = canvas.toDataURL("image/jpeg", 0.6);
        } catch {}
      }
      setThumbnails(thumbs);
    } catch (e) {
      console.error("Document extraction error:", e);
    } finally {
      setIsExtracting(false);
    }
  }, []);

  const handleStart = () => {
    if (!selectedFile) return;
    if (!generateFlashcards && !generateMc) return;
    onFileSelected(
      selectedFile,
      {
        flashcards: generateFlashcards,
        mcQuestions: generateMc,
        customPrompt: customPrompt.trim(),
        excludedSlides: Array.from(excludedSlides),
        customName: customName.trim() || stripExtension(selectedFile.name),
      },
      slides
    );
  };

  const handleReset = () => {
    setSelectedFile(null);
    setSlides([]);
    setExcludedSlides(new Set());
    setThumbnails({});
    setCustomPrompt("");
    setCustomName("");
    setShowSlides(false);
    setKind("pdf");
    setUnsupported(false);
  };

  const toggleSlide = (slideNumber: number) => {
    setExcludedSlides((prev) => {
      const next = new Set(prev);
      if (next.has(slideNumber)) {
        next.delete(slideNumber);
      } else {
        next.add(slideNumber);
      }
      return next;
    });
  };

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-lg mx-auto"
    >
      {selectedFile && !isProcessing ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="border-2 border-border rounded-lg p-8 space-y-5"
        >
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-primary shrink-0" />
            <div className="min-w-0 flex-1">
              <Input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Name des Materials"
                className="font-display font-semibold text-foreground"
              />
              <button onClick={handleReset} className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-1">
                Andere Datei wählen
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-display font-medium text-foreground">Was soll erstellt werden?</p>
            <div className="flex items-center gap-3">
              <Checkbox id="gen-fc" checked={generateFlashcards} onCheckedChange={(v) => setGenerateFlashcards(!!v)} />
              <Label htmlFor="gen-fc" className="text-sm text-foreground cursor-pointer">Karteikarten</Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox id="gen-mc" checked={generateMc} onCheckedChange={(v) => setGenerateMc(!!v)} />
              <Label htmlFor="gen-mc" className="text-sm text-foreground cursor-pointer">MC-Fragen</Label>
            </div>
          </div>

          {/* Slide selection */}
          {slides.length > 0 && (
            <div className="space-y-2">
              <button
                onClick={() => setShowSlides(!showSlides)}
                className="flex items-center gap-2 text-sm font-display font-medium text-foreground hover:text-primary transition-colors w-full"
              >
                {showSlides ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                {label}n auswählen ({slides.length - excludedSlides.size} / {slides.length} aktiv)
              </button>
              {showSlides && (
                <ScrollArea className="h-64 border border-border rounded-md p-2">
                  <div className="space-y-1.5 pr-3">
                    {slides.map((slide) => (
                      <label
                        key={slide.slideNumber}
                        className={`flex items-start gap-2.5 px-2 py-2 rounded cursor-pointer hover:bg-muted/50 transition-colors ${
                          excludedSlides.has(slide.slideNumber) ? "opacity-40" : ""
                        }`}
                      >
                        <Checkbox
                          checked={!excludedSlides.has(slide.slideNumber)}
                          onCheckedChange={() => toggleSlide(slide.slideNumber)}
                          className="mt-3"
                        />
                        {thumbnails[slide.slideNumber] && (
                          <img
                            src={thumbnails[slide.slideNumber]}
                            alt={`${label} ${slide.slideNumber}`}
                            className="w-16 h-auto rounded border border-border shrink-0 object-contain bg-white"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <span className="text-xs font-medium text-foreground">{label} {slide.slideNumber}</span>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {slide.text.slice(0, 100) || (slide.hasImages ? `[${slide.imageCount} Grafik(en)]` : "Kein Text")}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          )}

          {isExtracting && (
            <p className="text-xs text-muted-foreground animate-pulse">Inhalte werden geladen…</p>
          )}

          {/* Custom prompt */}
          <div className="space-y-2">
            <Label htmlFor="custom-prompt" className="text-sm font-display font-medium text-foreground">
              KI-Anweisungen (optional)
            </Label>
            <Textarea
              id="custom-prompt"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="z.B. 'Fokus auf Kapitel 3' oder 'Besonders detailliert bei Formeln'"
              className="text-sm min-h-[60px] resize-none"
              rows={2}
            />
          </div>

          <Button
            onClick={handleStart}
            disabled={(!generateFlashcards && !generateMc) || (slides.length > 0 && excludedSlides.size === slides.length)}
            className="w-full"
          >
            {slides.length > 0 && excludedSlides.size === slides.length ? `Keine ${label}n ausgewählt` : "Erstellen"}
          </Button>
        </motion.div>
      ) : (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`
            relative flex flex-col items-center justify-center gap-4 p-12
            border-2 border-dashed rounded-lg cursor-pointer
            transition-colors duration-200
            ${dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50"}
            ${isProcessing ? "pointer-events-none" : ""}
          `}
        >
          <input
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(",")}
            className="absolute inset-0 opacity-0 cursor-pointer"
            onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFile(file); }}
            disabled={isProcessing}
          />
          <AnimatePresence mode="wait">
            {isProcessing ? (
              <motion.div key="processing" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="flex flex-col items-center gap-4 w-full">
                <FileText className="w-10 h-10 text-primary" />
                <div className="w-full max-w-xs space-y-2">
                  <Progress value={progressPercent} className="h-2" />
                  <p className="text-sm text-muted-foreground text-center">{progressLabel}</p>
                </div>
              </motion.div>
            ) : (
              <motion.div key="upload" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="flex flex-col items-center gap-3">
                <Upload className="w-10 h-10 text-muted-foreground" />
                <div className="text-center">
                  <p className="font-display font-semibold text-foreground">Datei hochladen</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    PDF, Word (.docx), Markdown (.md), Jupyter Notebook (.ipynb) oder Textdatei hierher ziehen oder klicken
                  </p>
                  {unsupported && (
                    <p className="text-sm text-destructive mt-2">Dieses Dateiformat wird nicht unterstützt.</p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </label>
      )}
    </motion.div>
  );
}
