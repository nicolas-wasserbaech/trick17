import { useCallback, useState } from "react";
import { Upload, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Progress } from "./ui/progress";
import { Checkbox } from "./ui/checkbox";
import { Button } from "./ui/button";
import { Label } from "./ui/label";

export interface GenerateOptions {
  flashcards: boolean;
  mcQuestions: boolean;
}

interface PdfUploadProps {
  onFileSelected: (file: File, options: GenerateOptions) => void;
  isProcessing: boolean;
  progressPercent: number;
  progressLabel: string;
}

export function PdfUpload({ onFileSelected, isProcessing, progressPercent, progressLabel }: PdfUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [generateFlashcards, setGenerateFlashcards] = useState(true);
  const [generateMc, setGenerateMc] = useState(true);

  const handleFile = useCallback((file: File) => {
    if (file.type !== "application/pdf") return;
    setSelectedFile(file);
  }, []);

  const handleStart = () => {
    if (!selectedFile) return;
    if (!generateFlashcards && !generateMc) return;
    onFileSelected(selectedFile, { flashcards: generateFlashcards, mcQuestions: generateMc });
  };

  const handleReset = () => {
    setSelectedFile(null);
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
          className="border-2 border-border rounded-lg p-8 space-y-6"
        >
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-primary shrink-0" />
            <div className="min-w-0">
              <p className="font-display font-semibold text-foreground truncate">{selectedFile.name}</p>
              <button onClick={handleReset} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                Andere Datei wählen
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-display font-medium text-foreground">Was soll erstellt werden?</p>
            <div className="flex items-center gap-3">
              <Checkbox
                id="gen-fc"
                checked={generateFlashcards}
                onCheckedChange={(v) => setGenerateFlashcards(!!v)}
              />
              <Label htmlFor="gen-fc" className="text-sm text-foreground cursor-pointer">Karteikarten</Label>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox
                id="gen-mc"
                checked={generateMc}
                onCheckedChange={(v) => setGenerateMc(!!v)}
              />
              <Label htmlFor="gen-mc" className="text-sm text-foreground cursor-pointer">MC-Fragen</Label>
            </div>
          </div>

          <Button
            onClick={handleStart}
            disabled={!generateFlashcards && !generateMc}
            className="w-full"
          >
            Erstellen
          </Button>
        </motion.div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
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
            accept=".pdf"
            className="absolute inset-0 opacity-0 cursor-pointer"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
            disabled={isProcessing}
          />

          <AnimatePresence mode="wait">
            {isProcessing ? (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex flex-col items-center gap-4 w-full"
              >
                <FileText className="w-10 h-10 text-primary" />
                <div className="w-full max-w-xs space-y-2">
                  <Progress value={progressPercent} className="h-2" />
                  <p className="text-sm text-muted-foreground text-center">{progressLabel}</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="upload"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex flex-col items-center gap-3"
              >
                <Upload className="w-10 h-10 text-muted-foreground" />
                <div className="text-center">
                  <p className="font-display font-semibold text-foreground">PDF hochladen</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Vorlesungsfolien als PDF hierher ziehen oder klicken
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </label>
      )}
    </motion.div>
  );
}
