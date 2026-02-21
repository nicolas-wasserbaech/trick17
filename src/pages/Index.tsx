import { useState } from "react";
import { PdfUpload } from "@/components/PdfUpload";
import { FlashcardDeck, Card } from "@/components/FlashcardDeck";
import { extractTextFromPDF, PdfExtractionProgress } from "@/lib/pdf-parser";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { BookOpen } from "lucide-react";

const Index = () => {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const { toast } = useToast();

  const handleFile = async (file: File) => {
    setIsProcessing(true);
    setProgressPercent(0);
    setProgressLabel("PDF wird gelesen…");

    try {
      const text = await extractTextFromPDF(file, (p: PdfExtractionProgress) => {
        if (p.phase === "reading") {
          setProgressPercent(5);
          setProgressLabel("PDF wird gelesen…");
        } else if (p.phase === "extracting") {
          const pct = 5 + Math.round((p.current / p.total) * 45);
          setProgressPercent(pct);
          setProgressLabel(`Folie ${p.current} von ${p.total} wird extrahiert…`);
        }
      });

      if (!text.trim()) {
        toast({ title: "Fehler", description: "Die PDF enthält keinen extrahierbaren Text.", variant: "destructive" });
        setIsProcessing(false);
        return;
      }

      setProgressPercent(55);
      setProgressLabel("KI erstellt Karteikarten…");

      const { data, error } = await supabase.functions.invoke("generate-flashcards", {
        body: { text },
      });

      setProgressPercent(95);
      setProgressLabel("Karteikarten werden geladen…");

      if (error) throw error;

      if (data?.cards && Array.isArray(data.cards)) {
        setProgressPercent(100);
        setCards(data.cards);
      } else {
        throw new Error("Ungültiges Antwortformat");
      }
    } catch (e: any) {
      console.error(e);
      toast({
        title: "Fehler",
        description: e.message || "Karteikarten konnten nicht erstellt werden.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setCards(null);
    setProgressPercent(0);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 mb-4">
          <BookOpen className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Karteikarten Generator
        </h1>
        <p className="text-muted-foreground mt-2 max-w-md mx-auto">
          Lade deine Vorlesungsfolien als PDF hoch und erhalte sofort ein Karteikartenset zum Lernen.
        </p>
      </div>

      {cards ? (
        <FlashcardDeck cards={cards} onReset={handleReset} />
      ) : (
        <PdfUpload
          onFileSelected={handleFile}
          isProcessing={isProcessing}
          progressPercent={progressPercent}
          progressLabel={progressLabel}
        />
      )}
    </div>
  );
};

export default Index;
