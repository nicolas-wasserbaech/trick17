import { useEffect, useState } from "react";
import { Flashcard } from "./Flashcard";
import { Button } from "./ui/button";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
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
  const [flipped, setFlipped] = useState(false);
  const [hasReachedEnd, setHasReachedEnd] = useState(false);

  const updateIndex = (newIndex: number) => {
    setCurrentIndex(newIndex);
    setFlipped(false);
    onIndexChange?.(newIndex);
    if (newIndex === cards.length - 1 && !hasReachedEnd) {
      setHasReachedEnd(true);
      onSetComplete?.();
    }
  };

  const goNext = () => updateIndex(Math.min(currentIndex + 1, cards.length - 1));
  const goPrev = () => updateIndex(Math.max(currentIndex - 1, 0));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (flipped) goNext();
        else setFlipped(true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (flipped) setFlipped(false);
        else goPrev();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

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
        flipped={flipped}
        onFlip={() => setFlipped(!flipped)}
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

    </motion.div>
  );
}
