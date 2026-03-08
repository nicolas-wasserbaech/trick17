import { useState } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

interface FlashcardProps {
  question: string;
  answer: string;
  index: number;
  total: number;
}

export function Flashcard({ question, answer, index, total }: FlashcardProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="w-full max-w-xl mx-auto perspective-1000">
      <p className="text-sm text-muted-foreground text-center mb-3 font-display">
        Karte {index + 1} von {total}
      </p>
      <motion.div
        className="relative w-full min-h-[280px] cursor-pointer"
        onClick={() => setFlipped(!flipped)}
        style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 200, damping: 25 }}
      >
        {/* Front */}
        <div
          className="absolute inset-0 rounded-lg bg-card border border-border p-8 flex flex-col justify-center items-center shadow-sm"
          style={{ backfaceVisibility: "hidden" }}
        >
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-4 font-display">Frage</p>
          <div className="text-lg text-center text-card-foreground leading-relaxed prose prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{question}</ReactMarkdown>
          </div>
          <p className="text-xs text-muted-foreground mt-6">Klicken zum Umdrehen</p>
        </div>

        {/* Back */}
        <div
          className="absolute inset-0 rounded-lg bg-primary/5 border border-primary/20 p-8 flex flex-col justify-center items-center shadow-sm"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <p className="text-xs uppercase tracking-wider text-primary mb-4 font-display">Antwort</p>
          <div className="text-lg text-center text-foreground leading-relaxed prose prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{answer}</ReactMarkdown>
          </div>
          <p className="text-xs text-muted-foreground mt-6">Klicken zum Umdrehen</p>
        </div>
      </motion.div>
    </div>
  );
}
