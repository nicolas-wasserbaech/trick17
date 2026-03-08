import { useState } from "react";
import { Button } from "./ui/button";
import { ChevronLeft, ChevronRight, RefreshCw, Check, X } from "lucide-react";
import { motion } from "framer-motion";
import { Progress } from "./ui/progress";
import { cn } from "@/lib/utils";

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
}

export function McQuiz({ questions, onReset, onIndexChange, onRegenerate, isRegenerating }: McQuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [answeredSet, setAnsweredSet] = useState<Set<number>>(new Set());

  const q = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;

  const goTo = (idx: number) => {
    if (idx < 0 || idx >= questions.length) return;
    setCurrentIndex(idx);
    onIndexChange?.(idx);
    setSelected([]);
    setSubmitted(false);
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
  };

  const isFinished = answeredSet.size === questions.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-xl mx-auto flex flex-col gap-6"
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

      <Progress value={progress} className="h-1.5" />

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

        {isFinished && (
          <div className="text-center p-4 rounded-md bg-primary/5 border border-primary/20">
            <p className="font-display font-semibold text-foreground">
              Ergebnis: {score} von {questions.length} richtig
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-center gap-3">
        <Button variant="outline" size="icon" onClick={() => goTo(currentIndex - 1)} disabled={currentIndex === 0}>
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <Button variant="outline" size="icon" onClick={() => goTo(currentIndex + 1)} disabled={currentIndex === questions.length - 1}>
          <ChevronRight className="w-5 h-5" />
        </Button>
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
                  ? "border-success bg-success"
                  : "border-muted-foreground/40 bg-transparent hover:border-muted-foreground"
            )}
            aria-label={`Frage ${idx + 1}`}
          />
        ))}
      </div>
    </motion.div>
  );
}
