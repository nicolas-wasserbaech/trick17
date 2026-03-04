import { useState, useEffect } from "react";
import { PdfUpload } from "@/components/PdfUpload";
import { FlashcardDeck, Card } from "@/components/FlashcardDeck";
import { McQuiz, McQuestion } from "@/components/McQuiz";
import { PdfSetSidebar } from "@/components/PdfSetSidebar";
import { extractTextFromPDF, PdfExtractionProgress } from "@/lib/pdf-parser";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Layers, ListChecks } from "lucide-react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Mode = "flashcards" | "mc";

const Index = () => {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [mcQuestions, setMcQuestions] = useState<McQuestion[] | null>(null);
  const [mode, setMode] = useState<Mode>("flashcards");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { toast } = useToast();
  const { user } = useAuth();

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
          const pct = 5 + Math.round((p.current / p.total) * 25);
          setProgressPercent(pct);
          setProgressLabel(`Folie ${p.current} von ${p.total} wird extrahiert…`);
        }
      });

      if (!text.trim()) {
        toast({ title: "Fehler", description: "Die PDF enthält keinen extrahierbaren Text.", variant: "destructive" });
        setIsProcessing(false);
        return;
      }

      // Save PDF set
      const name = file.name.replace(/\.pdf$/i, "");
      const { data: pdfSet, error: insertError } = await supabase
        .from("pdf_sets")
        .insert({ name, extracted_text: text, user_id: user!.id })
        .select("id")
        .single();

      if (insertError) throw insertError;
      const setId = pdfSet.id;

      // Generate flashcards
      setProgressPercent(35);
      setProgressLabel("KI erstellt Karteikarten…");

      const { data: fcData, error: fcError } = await supabase.functions.invoke("generate-flashcards", { body: { text } });
      if (fcError) throw fcError;

      if (fcData?.cards && Array.isArray(fcData.cards)) {
        // Save flashcards to DB
        const fcRows = fcData.cards.map((c: Card) => ({ pdf_set_id: setId, question: c.question, answer: c.answer }));
        await supabase.from("flashcards").insert(fcRows);
        setCards(fcData.cards);
      }

      // Generate MC questions
      setProgressPercent(65);
      setProgressLabel("KI erstellt MC-Fragen…");

      const { data: mcData, error: mcError } = await supabase.functions.invoke("generate-mc-questions", { body: { text } });
      if (mcError) throw mcError;

      if (mcData?.questions && Array.isArray(mcData.questions)) {
        const mcRows = mcData.questions.map((q: McQuestion) => ({
          pdf_set_id: setId,
          question: q.question,
          options: q.options,
          correct_indices: q.correct_indices,
        }));
        await supabase.from("mc_questions").insert(mcRows);
        setMcQuestions(mcData.questions);
      }

      setProgressPercent(100);
      setSelectedSetId(setId);
      setRefreshTrigger((t) => t + 1);
    } catch (e: any) {
      console.error(e);
      toast({
        title: "Fehler",
        description: e.message || "Inhalte konnten nicht erstellt werden.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const loadSet = async (setId: string) => {
    setSelectedSetId(setId);
    setCards(null);
    setMcQuestions(null);

    const [{ data: fcData }, { data: mcData }] = await Promise.all([
      supabase.from("flashcards").select("question, answer").eq("pdf_set_id", setId),
      supabase.from("mc_questions").select("question, options, correct_indices").eq("pdf_set_id", setId),
    ]);

    if (fcData && fcData.length > 0) setCards(fcData);
    if (mcData && mcData.length > 0) {
      setMcQuestions(mcData.map((q: any) => ({
        question: q.question,
        options: q.options as string[],
        correct_indices: q.correct_indices as number[],
      })));
    }
  };

  const handleReset = () => {
    setCards(null);
    setMcQuestions(null);
    setSelectedSetId(null);
    setProgressPercent(0);
  };

  const hasContent = cards || mcQuestions;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <PdfSetSidebar
          selectedSetId={selectedSetId}
          onSelectSet={loadSet}
          onNewUpload={handleReset}
          refreshTrigger={refreshTrigger}
        />

        <div className="flex-1 flex flex-col">
          <header className="h-12 flex items-center border-b border-border px-4 gap-3">
            <SidebarTrigger />
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              <span className="font-display font-semibold text-foreground text-sm">Karteikarten Generator</span>
            </div>

            {hasContent && (
              <div className="ml-auto flex items-center gap-1 bg-muted rounded-md p-0.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMode("flashcards")}
                  className={cn(
                    "h-7 text-xs rounded",
                    mode === "flashcards" && "bg-background shadow-sm text-foreground"
                  )}
                >
                  <Layers className="w-3.5 h-3.5 mr-1" />
                  Karteikarten
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMode("mc")}
                  className={cn(
                    "h-7 text-xs rounded",
                    mode === "mc" && "bg-background shadow-sm text-foreground"
                  )}
                >
                  <ListChecks className="w-3.5 h-3.5 mr-1" />
                  MC-Quiz
                </Button>
              </div>
            )}
          </header>

          <main className="flex-1 flex items-center justify-center px-4 py-12">
            {hasContent ? (
              mode === "flashcards" && cards ? (
                <FlashcardDeck cards={cards} onReset={handleReset} />
              ) : mode === "mc" && mcQuestions ? (
                <McQuiz questions={mcQuestions} onReset={handleReset} />
              ) : (
                <div className="text-center text-muted-foreground">
                  <p>Keine {mode === "flashcards" ? "Karteikarten" : "MC-Fragen"} für diesen Foliensatz.</p>
                </div>
              )
            ) : (
              <div className="w-full max-w-lg mx-auto">
                <div className="mb-8 text-center">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 mb-4">
                    <BookOpen className="w-7 h-7 text-primary" />
                  </div>
                  <h1 className="text-3xl font-display font-bold text-foreground">
                    Karteikarten Generator
                  </h1>
                  <p className="text-muted-foreground mt-2 max-w-md mx-auto">
                    Lade deine Vorlesungsfolien als PDF hoch und erhalte Karteikarten und MC-Fragen zum Lernen.
                  </p>
                </div>
                <PdfUpload
                  onFileSelected={handleFile}
                  isProcessing={isProcessing}
                  progressPercent={progressPercent}
                  progressLabel={progressLabel}
                />
              </div>
            )}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Index;
