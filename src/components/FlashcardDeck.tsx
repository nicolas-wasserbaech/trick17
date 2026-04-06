import { useState } from "react";
import { Flashcard } from "./Flashcard";
import { Button } from "./ui/button";
import { ChevronLeft, ChevronRight, RefreshCw, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { Progress } from "./ui/progress";

export interface Card {
  question: string;
  answer: string;
}

interface FlashcardDeckProps {
  cards: Card[];
  onReset: () => void;
  onIndexChange?: (index: number) => void;
  onRegenerate?: () => void;
  isRegenerating?: boolean;
  onSetComplete?: () => void;
}

export function FlashcardDeck({ cards, onReset, onIndexChange, onRegenerate, isRegenerating, onSetComplete }: FlashcardDeckProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hasReachedEnd, setHasReachedEnd] = useState(false);

  const updateIndex = (newIndex: number) => {
    setCurrentIndex(newIndex);
    onIndexChange?.(newIndex);
    if (newIndex === cards.length - 1 && !hasReachedEnd) {
      setHasReachedEnd(true);
      onSetComplete?.();
    }
  };

  const goNext = () => updateIndex(Math.min(currentIndex + 1, cards.length - 1));
  const goPrev = () => updateIndex(Math.max(currentIndex - 1, 0));

  const progress = ((currentIndex + 1) / cards.length) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-xl mx-auto flex flex-col gap-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display font-semibold text-foreground">
          {cards.length} Karteikarten
        </h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRegenerate}
          disabled={isRegenerating}
          className="text-muted-foreground"
        >
          <RefreshCw className={`w-4 h-4 mr-1 ${isRegenerating ? "animate-spin" : ""}`} />
          {isRegenerating ? "Generiere…" : "Neue Karteikarten"}
        </Button>
      </div>

      <Progress value={progress} className="h-1.5" />

      <Flashcard
        key={currentIndex}
        question={cards[currentIndex].question}
        answer={cards[currentIndex].answer}
        index={currentIndex}
        total={cards.length}
      />

      <div className="flex justify-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={goPrev}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={goNext}
          disabled={currentIndex === cards.length - 1}
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1.5 mt-1">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>KI-generierte Inhalte können fehlerhaft sein. Bitte überprüfe die Antworten selbst. Fehler gefunden? Nutze den KI-Chat, um darauf hinzuweisen.</span>
      </p>
    </motion.div>
  );
}
