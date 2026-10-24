import { useEffect, useState } from "react";
import { Flashcard } from "./Flashcard";
import { Button } from "./ui/button";
import { Bookmark, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { Progress } from "./ui/progress";

export interface Card {
  id?: string;
  bookmarked?: boolean;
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
  onToggleBookmark?: (index: number) => void;
  isBookmarkSaving?: boolean;
}

export function FlashcardDeck({ cards, onReset, onIndexChange, onRegenerate, isRegenerating, onSetComplete, onToggleBookmark, isBookmarkSaving }: FlashcardDeckProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hasReachedEnd, setHasReachedEnd] = useState(false);
  const [bookmarksOnly, setBookmarksOnly] = useState(false);
  const visibleIndices = cards.flatMap((card, index) => !bookmarksOnly || card.bookmarked ? [index] : []);
  const position = Math.max(0, visibleIndices.indexOf(currentIndex));
  const activeIndex = visibleIndices[position];
  const activeCard = activeIndex === undefined ? undefined : cards[activeIndex];
  const bookmarkCount = cards.filter(card => card.bookmarked).length;

  useEffect(() => {
    if (activeIndex !== undefined) {
      if (activeIndex !== currentIndex) {
        setCurrentIndex(activeIndex);
        setFlipped(false);
      }
      onIndexChange?.(activeIndex);
    }
  }, [activeIndex, currentIndex, onIndexChange]);

  const changeView = (onlyBookmarks: boolean) => {
    setBookmarksOnly(onlyBookmarks);
    setCurrentIndex(0);
    setFlipped(false);
  };

  const updateIndex = (newIndex: number) => {
    setCurrentIndex(newIndex);
    setFlipped(false);
    onIndexChange?.(newIndex);
    if (!bookmarksOnly && newIndex === cards.length - 1 && !hasReachedEnd) {
      setHasReachedEnd(true);
      onSetComplete?.();
    }
  };

  const goNext = () => {
    const next = visibleIndices[position + 1];
    if (next !== undefined) updateIndex(next);
  };
  const goPrev = () => {
    const previous = visibleIndices[position - 1];
    if (previous !== undefined) updateIndex(previous);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (!activeCard) return;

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

  const progress = visibleIndices.length ? ((position + 1) / visibleIndices.length) * 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-xl mx-auto flex flex-col gap-6"
    >
      <div className="flex items-center justify-between flex-wrap gap-2">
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

      <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Karteikartenansicht">
        <Button size="sm" variant={bookmarksOnly ? "outline" : "secondary"} aria-pressed={!bookmarksOnly} onClick={() => changeView(false)} className="hover:bg-primary/90">
          Alle Karten ({cards.length})
        </Button>
        <Button size="sm" variant={bookmarksOnly ? "secondary" : "outline"} aria-pressed={bookmarksOnly} onClick={() => changeView(true)} className="hover:bg-primary/90">
          <Bookmark /> Lesezeichen ({bookmarkCount})
        </Button>
        {activeCard && onToggleBookmark && activeIndex !== undefined && (
          <Button
            variant={activeCard.bookmarked ? "secondary" : "outline"}
            size="icon"
            className="ml-auto shrink-0 hover:bg-primary/90"
            aria-label={activeCard.bookmarked ? "Lesezeichen entfernen" : "Lesezeichen setzen"}
            title={activeCard.bookmarked ? "Lesezeichen entfernen" : "Lesezeichen setzen"}
            aria-pressed={!!activeCard.bookmarked}
            disabled={isBookmarkSaving}
            onClick={() => onToggleBookmark(activeIndex)}
          >
            <Bookmark className={activeCard.bookmarked ? "fill-current" : ""} />
          </Button>
        )}
      </div>

      <Progress value={progress} className="h-1.5" />

      {activeCard ? <>
      <Flashcard
        key={activeIndex}
        question={activeCard.question}
        answer={activeCard.answer}
        index={position}
        total={visibleIndices.length}
        flipped={flipped}
        onFlip={() => setFlipped(!flipped)}
      />

      <div className="flex justify-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={goPrev}
          disabled={position === 0}
          aria-label="Vorherige Karte"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={goNext}
          disabled={position === visibleIndices.length - 1}
          aria-label="Nächste Karte"
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>
      </> : <p className="py-12 text-center text-muted-foreground">{bookmarksOnly ? "Keine Lesezeichen in diesem Satz." : "Keine Karteikarten in diesem Satz."}</p>}

    </motion.div>
  );
}
