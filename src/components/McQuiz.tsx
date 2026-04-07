import { useState } from "react";
import { Button } from "./ui/button";
import { ChevronLeft, ChevronRight, RefreshCw, Check, X, Flag } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { ScrollArea } from "./ui/scroll-area";

export interface McQuestion {
  question: string;
  options: string[];
  correct_indices: number[];
}

interface McQuizProps {
  questions: McQuestion[];
  onReset: () => void;
  onIndexChange?: (index: number) => void;
  onRegenerate?: () => void;
  isRegenerating?: boolean;
  onSetComplete?: () => void;
}

interface QuestionResult {
  selectedIndices: number[];
  isCorrect: boolean;
}

export function McQuiz({ questions, onReset, onIndexChange, onRegenerate, isRegenerating, onSetComplete }: McQuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [answeredSet, setAnsweredSet] = useState<Set<number>>(new Set());
  const [results, setResults] = useState<Map<number, QuestionResult>>(new Map());
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  const [hasTriggeredComplete, setHasTriggeredComplete] = useState(false);

  const q = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const allAnswered = answeredSet.size === questions.length;

  const goTo = (idx: number) => {
    if (idx < 0 || idx >= questions.length) return;
    setCurrentIndex(idx);
    onIndexChange?.(idx);
    const prevResult = results.get(idx);
    if (prevResult) {
      setSelected(prevResult.selectedIndices);
      setSubmitted(true);
    } else {
      setSelected([]);
      setSubmitted(false);
    }
  };

  const toggleOption = (idx: number) => {
    if (submitted) return;
    setSelected((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleSubmit = () => {
    if (selected.length === 0) return;
    setSubmitted(true);
    setAnsweredCount((c) => c + 1);
    setAnsweredSet((prev) => new Set(prev).add(currentIndex));
    const isCorrect =
      selected.length === q.correct_indices.length &&
      selected.every((s) => q.correct_indices.includes(s));
    if (isCorrect) setScore((s) => s + 1);
    setResults((prev) => {
      const next = new Map(prev);
      next.set(currentIndex, { selectedIndices: [...selected], isCorrect });
      return next;
    });
  };

  const handleFinish = () => {
    if (allAnswered) {
      setShowResultsDialog(true);
      if (!hasTriggeredComplete) {
        setHasTriggeredComplete(true);
        onSetComplete?.();
      }
    } else {
      setShowConfirmDialog(true);
    }
  };

  const confirmFinish = () => {
    setShowConfirmDialog(false);
    setShowResultsDialog(true);
    if (!hasTriggeredComplete) {
      setHasTriggeredComplete(true);
      onSetComplete?.();
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl mx-auto flex flex-col gap-6 pb-8"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-foreground">
            {questions.length} MC-Fragen
          </h2>
          <div className="flex items-center gap-3">
            {answeredCount > 0 && (
              <span className="text-sm text-muted-foreground">
                {score}/{answeredCount} richtig
              </span>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={onRegenerate}
              disabled={isRegenerating}
              className="text-muted-foreground"
            >
              <RefreshCw className={`w-4 h-4 mr-1 ${isRegenerating ? "animate-spin" : ""}`} />
              {isRegenerating ? "Generiere…" : "Neue MC-Fragen"}
            </Button>
          </div>
        </div>


        <div className="rounded-lg bg-card border border-border p-6 space-y-5">
          <p className="text-sm text-muted-foreground font-display">
            Frage {currentIndex + 1} von {questions.length}
          </p>
          <p className="text-lg text-card-foreground leading-relaxed">{q.question}</p>
          <p className="text-xs text-muted-foreground">Mehrere Antworten möglich</p>

          <div className="space-y-2">
            {q.options.map((opt, idx) => {
              const isSelected = selected.includes(idx);
              const isCorrect = q.correct_indices.includes(idx);

              let optionClass = "border-border bg-background hover:bg-muted/50";
              if (submitted) {
                if (isCorrect) optionClass = "border-success bg-success/10";
                else if (isSelected && !isCorrect) optionClass = "border-destructive bg-destructive/10";
              } else if (isSelected) {
                optionClass = "border-primary bg-primary/5";
              }

              return (
                <button
                  key={idx}
                  onClick={() => toggleOption(idx)}
                  className={cn(
                    "w-full text-left p-3 rounded-md border transition-colors flex items-center gap-3",
                    optionClass
                  )}
                >
                  <span className="w-6 h-6 rounded border flex items-center justify-center text-xs font-display shrink-0">
                    {submitted ? (
                      isCorrect ? <Check className="w-4 h-4 text-success" /> : isSelected ? <X className="w-4 h-4 text-destructive" /> : String.fromCharCode(65 + idx)
                    ) : (
                      String.fromCharCode(65 + idx)
                    )}
                  </span>
                  <span className="text-sm text-foreground">{opt}</span>
                </button>
              );
            })}
          </div>

          {!submitted && (
            <Button onClick={handleSubmit} disabled={selected.length === 0} className="w-full">
              Antwort prüfen
            </Button>
          )}
        </div>

        <div className="flex justify-center gap-3">
          <Button variant="outline" size="icon" onClick={() => goTo(currentIndex - 1)} disabled={currentIndex === 0}>
            <ChevronLeft className="w-5 h-5" />
          </Button>
          {isLastQuestion ? (
            <Button variant="outline" size="icon" onClick={handleFinish} className="border-primary text-primary hover:bg-primary/10">
              <Flag className="w-5 h-5" />
            </Button>
          ) : (
            <Button variant="outline" size="icon" onClick={() => goTo(currentIndex + 1)}>
              <ChevronRight className="w-5 h-5" />
            </Button>
          )}
        </div>

        {/* Dot navigation */}
        <div className="flex justify-center flex-wrap gap-2">
          {questions.map((_, idx) => (
            <button
              key={idx}
              onClick={() => goTo(idx)}
              className={cn(
                "w-3.5 h-3.5 rounded-full border-2 transition-all",
                idx === currentIndex
                  ? "border-primary bg-primary scale-110"
                  : answeredSet.has(idx)
                    ? results.get(idx)?.isCorrect
                      ? "border-success bg-success"
                      : "border-destructive bg-destructive"
                    : "border-muted-foreground/40 bg-transparent hover:border-muted-foreground"
              )}
              aria-label={`Frage ${idx + 1}`}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground text-center mt-1">
          KI-generierte Inhalte können fehlerhaft sein. Bitte überprüfe die Antworten selbst. Fehler gefunden? Nutze den KI-Chat, um darauf hinzuweisen.
        </p>
      </motion.div>

      {/* Confirm dialog for incomplete quiz */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Fragensatz abschließen?</AlertDialogTitle>
            <AlertDialogDescription>
              Du hast erst {answeredSet.size} von {questions.length} Fragen beantwortet.
              Möchtest du den Fragensatz trotzdem abschließen?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zurück</AlertDialogCancel>
            <AlertDialogAction onClick={confirmFinish}>Abschließen</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Results overview dialog */}
      <Dialog open={showResultsDialog} onOpenChange={setShowResultsDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">
              Ergebnis: {score} von {answeredSet.size} richtig
              {answeredSet.size < questions.length && (
                <span className="text-sm font-normal text-muted-foreground ml-2">
                  ({questions.length - answeredSet.size} übersprungen)
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-3 pr-3">
              {questions.map((question, idx) => {
                const result = results.get(idx);
                const wasSkipped = !result;

                return (
                  <button
                    key={idx}
                    onClick={() => {
                      setShowResultsDialog(false);
                      goTo(idx);
                    }}
                    className={cn(
                      "w-full text-left p-3 rounded-md border transition-colors flex items-start gap-3",
                      wasSkipped
                        ? "border-border bg-muted/30"
                        : result.isCorrect
                          ? "border-success/50 bg-success/5"
                          : "border-destructive/50 bg-destructive/5"
                    )}
                  >
                    <span className="shrink-0 mt-0.5">
                      {wasSkipped ? (
                        <span className="w-5 h-5 rounded-full border-2 border-muted-foreground/40 flex items-center justify-center text-xs text-muted-foreground">–</span>
                      ) : result.isCorrect ? (
                        <Check className="w-5 h-5 text-success" />
                      ) : (
                        <X className="w-5 h-5 text-destructive" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground font-display">Frage {idx + 1}</p>
                      <p className="text-sm text-foreground line-clamp-2">{question.question}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}
