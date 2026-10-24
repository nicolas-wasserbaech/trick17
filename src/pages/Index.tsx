import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { PdfUpload, GenerateOptions } from "@/components/PdfUpload";
import { stripExtension } from "@/lib/doc-parser";
import { FlashcardDeck, Card } from "@/components/FlashcardDeck";
import { McQuiz, McQuestion } from "@/components/McQuiz";
import { PdfSetSidebar, SelectedContent } from "@/components/PdfSetSidebar";
import { GuestSidebar } from "@/components/GuestSidebar";
import { AiChat, CorrectionData } from "@/components/AiChat";
import { GuestBanner } from "@/components/GuestBanner";
import { AuthPromptDialog } from "@/components/AuthPromptDialog";
import { SlideData } from "@/lib/pdf-parser";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useGuest } from "@/contexts/GuestContext";
import { useToast } from "@/hooks/use-toast";
import trick17Logo from "@/assets/trick17-logo.png";
import { SidebarProvider } from "@/components/ui/sidebar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const Index = () => {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [mcQuestions, setMcQuestions] = useState<McQuestion[] | null>(null);
  const [selected, setSelected] = useState<SelectedContent | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [regenDialog, setRegenDialog] = useState<{ pdfSetId: string; type: "flashcards" | "mc" } | null>(null);
  const [regenPrompt, setRegenPrompt] = useState("");
  const [chatHintKey, setChatHintKey] = useState(0);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [currentMcIndex, setCurrentMcIndex] = useState(0);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [isBookmarkSaving, setIsBookmarkSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { addGuestPdfSet, addGuestFlashcardSet, addGuestMcSet, updateGuestCards, guestData } = useGuest();
  const navigate = useNavigate();

  const isGuest = !user;

  const chatContext = useMemo(() => {
    if (selected?.type === "flashcards" && cards && cards[currentCardIndex]) {
      const c = cards[currentCardIndex];
      return `Aktuelle Karteikarte (${currentCardIndex + 1}/${cards.length}):\nFrage: ${c.question}\nAntwort: ${c.answer}`;
    }
    if (selected?.type === "mc" && mcQuestions && mcQuestions[currentMcIndex]) {
      const q = mcQuestions[currentMcIndex];
      return `Aktuelle MC-Frage (${currentMcIndex + 1}/${mcQuestions.length}):\nFrage: ${q.question}\nOptionen: ${q.options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(", ")}\nKorrekte Antworten: ${q.correct_indices.map((i) => String.fromCharCode(65 + i)).join(", ")}`;
    }
    return undefined;
  }, [selected, cards, mcQuestions, currentCardIndex, currentMcIndex]);

  const handleFile = async (file: File, options: GenerateOptions, slides: SlideData[]) => {
    setIsProcessing(true);
    setProgressPercent(0);
    setProgressLabel("Datei wird verarbeitet…");

    try {
      const activeSlides = slides.filter(s => !options.excludedSlides.includes(s.slideNumber));
      const text = activeSlides.map(s => s.fullContent).join("\n\n");

      if (!text.trim()) {
        toast({ title: "Fehler", description: "Keine Folien mit extrahierbarem Text ausgewählt.", variant: "destructive" });
        setIsProcessing(false);
        return;
      }

      setProgressPercent(10);
      setProgressLabel("Datei wird gespeichert…");

      const name = options.customName || stripExtension(file.name);
      const fullText = slides.map(s => s.fullContent).join("\n\n");

      if (isGuest) {
        // Guest mode: use edge functions but store in memory
        const guestPdfSetId = `guest-${crypto.randomUUID()}`;
        let defaultType: "flashcards" | "mc" = "flashcards";
        const newPdfSet = {
          id: guestPdfSetId,
          name,
          extractedText: fullText,
          flashcardSets: [] as { id: string; name: string; cards: Card[] }[],
          mcQuestionSets: [] as { id: string; name: string; questions: McQuestion[] }[],
        };

        if (options.flashcards) {
          setProgressPercent(35);
          setProgressLabel("KI erstellt Karteikarten…");
          const { data: fcData, error: fcError } = await supabase.functions.invoke("generate-flashcards", { body: { text, customPrompt: options.customPrompt } });
          if (fcError) throw fcError;
          if (fcData?.cards && Array.isArray(fcData.cards)) {
            const fcSetId = `guest-fc-${crypto.randomUUID()}`;
            newPdfSet.flashcardSets.push({ id: fcSetId, name: "Satz 1", cards: fcData.cards });
            setCards(fcData.cards);
            defaultType = "flashcards";
          }
        }

        if (options.mcQuestions) {
          setProgressPercent(options.flashcards ? 65 : 35);
          setProgressLabel("KI erstellt MC-Fragen…");
          const { data: mcData, error: mcError } = await supabase.functions.invoke("generate-mc-questions", { body: { text, customPrompt: options.customPrompt } });
          if (mcError) throw mcError;
          if (mcData?.questions && Array.isArray(mcData.questions)) {
            const mcSetId = `guest-mc-${crypto.randomUUID()}`;
            newPdfSet.mcQuestionSets.push({ id: mcSetId, name: "Satz 1", questions: mcData.questions });
            setMcQuestions(mcData.questions);
            if (!options.flashcards) defaultType = "mc";
          }
        }

        addGuestPdfSet(newPdfSet);
        setProgressPercent(100);
        const defaultSetId = defaultType === "flashcards"
          ? (newPdfSet.flashcardSets[0]?.id ?? "")
          : (newPdfSet.mcQuestionSets[0]?.id ?? "");
        setSelected({ pdfSetId: guestPdfSetId, type: defaultType, setId: defaultSetId });
      } else {
        // Authenticated mode: use Supabase DB
        if (!user) return;
        const isPdf = file.name.toLowerCase().endsWith(".pdf");
        const filePath = `${user.id}/${crypto.randomUUID()}.pdf`;
        let uploadError: unknown = null;
        if (isPdf) {
          const { error } = await supabase.storage.from("pdfs").upload(filePath, file);
          uploadError = error;
          if (error) console.error("PDF upload error:", error);
        }

        const { data: pdfSet, error: insertError } = await supabase
          .from("pdf_sets")
          .insert({ name, extracted_text: fullText, user_id: user.id, pdf_file_path: !isPdf || uploadError ? null : filePath })
          .select("id")
          .single();
        if (insertError) throw insertError;
        const pdfSetId = pdfSet.id;

        let defaultType: "flashcards" | "mc" = "flashcards";
        let defaultSetId = "";

        if (options.flashcards) {
          setProgressPercent(35);
          setProgressLabel("KI erstellt Karteikarten…");
          const { data: fcData, error: fcError } = await supabase.functions.invoke("generate-flashcards", { body: { text, customPrompt: options.customPrompt } });
          if (fcError) throw fcError;
          if (fcData?.cards && Array.isArray(fcData.cards)) {
            const { data: fcSet, error: fcSetError } = await supabase.from("flashcard_sets").insert({ pdf_set_id: pdfSetId, name: "Satz 1" }).select("id").single();
            if (fcSetError) throw fcSetError;
            if (fcSet) {
              const fcRows = fcData.cards.map((c: Card) => ({ pdf_set_id: pdfSetId, flashcard_set_id: fcSet.id, question: c.question, answer: c.answer }));
              const { data: savedCards, error: saveError } = await supabase.from("flashcards").insert(fcRows).select("id, question, answer");
              if (saveError) throw saveError;
              setCards(savedCards);
              defaultSetId = fcSet.id;
            }
            defaultType = "flashcards";
          }
        }

        if (options.mcQuestions) {
          setProgressPercent(options.flashcards ? 65 : 35);
          setProgressLabel("KI erstellt MC-Fragen…");
          const { data: mcData, error: mcError } = await supabase.functions.invoke("generate-mc-questions", { body: { text, customPrompt: options.customPrompt } });
          if (mcError) throw mcError;
          if (mcData?.questions && Array.isArray(mcData.questions)) {
            const { data: mcSet } = await supabase.from("mc_question_sets").insert({ pdf_set_id: pdfSetId, name: "Satz 1" }).select("id").single();
            if (mcSet) {
              if (!options.flashcards) defaultSetId = mcSet.id;
              const mcRows = mcData.questions.map((q: McQuestion) => ({
                pdf_set_id: pdfSetId, mc_question_set_id: mcSet.id,
                question: q.question, options: q.options, correct_indices: q.correct_indices,
              }));
              await supabase.from("mc_questions").insert(mcRows);
            }
            setMcQuestions(mcData.questions);
            if (!options.flashcards) defaultType = "mc";
          }
        }

        setProgressPercent(100);
        setSelected({ pdfSetId, type: defaultType, setId: defaultSetId });
        setCurrentCardIndex(0);
        setRefreshTrigger((t) => t + 1);
      }
    } catch (e: any) {
      console.error(e);
      toast({ title: "Fehler", description: e.message || "Inhalte konnten nicht erstellt werden.", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  const loadSubSet = async (sel: SelectedContent) => {
    setSelected(sel);
    setCards(null);
    setMcQuestions(null);
    setCurrentCardIndex(0);
    setCurrentMcIndex(0);
    setChatHintKey((k) => k + 1);

    if (isGuest) {
      // Load from guest data
      const pdfSet = guestData.find((p) => p.id === sel.pdfSetId);
      if (!pdfSet) return;
      if (sel.type === "flashcards") {
        const fcSet = pdfSet.flashcardSets.find((s) => s.id === sel.setId);
        if (fcSet) setCards(fcSet.cards);
      } else {
        const mcSet = pdfSet.mcQuestionSets.find((s) => s.id === sel.setId);
        if (mcSet) setMcQuestions(mcSet.questions);
      }
    } else {
      if (sel.type === "flashcards") {
        const { data, error } = await supabase
          .from("flashcards")
          .select("id, question, answer")
          .eq("flashcard_set_id", sel.setId);
        if (error) {
          toast({ title: "Fehler", description: "Karteikarten konnten nicht geladen werden.", variant: "destructive" });
          return;
        }
        if (data && data.length > 0) {
          const { data: bookmarks, error: bookmarkError } = await supabase.from("flashcard_bookmarks").select("flashcard_id").in("flashcard_id", data.map(card => card.id));
          if (bookmarkError) toast({ title: "Fehler", description: "Lesezeichen konnten nicht geladen werden.", variant: "destructive" });
          const markedIds = new Set(bookmarks?.map(bookmark => bookmark.flashcard_id));
          setCards(data.map(card => ({ ...card, bookmarked: markedIds.has(card.id) })));
        }
      } else {
        const { data } = await supabase
          .from("mc_questions")
          .select("question, options, correct_indices")
          .eq("mc_question_set_id", sel.setId);
        if (data && data.length > 0) {
          setMcQuestions(data.map((q: any) => ({
            question: q.question,
            options: q.options as string[],
            correct_indices: q.correct_indices as number[],
          })));
        }
      }
    }
  };

  const showRegenDialog = (pdfSetId: string, type: "flashcards" | "mc") => {
    setRegenPrompt("");
    setRegenDialog({ pdfSetId, type });
  };

  const handleRegenerate = async (pdfSetId: string, type: "flashcards" | "mc", customPrompt?: string) => {
    setRegenDialog(null);
    setIsProcessing(true);
    setProgressPercent(10);
    setProgressLabel(type === "flashcards" ? "KI erstellt neue Karteikarten…" : "KI erstellt neue MC-Fragen…");

    try {
      if (isGuest) {
        const pdfSet = guestData.find((p) => p.id === pdfSetId);
        if (!pdfSet) throw new Error("Kein Text gefunden");
        const text = pdfSet.extractedText;

        if (type === "flashcards") {
          setProgressPercent(40);
          const { data: fcData, error } = await supabase.functions.invoke("generate-flashcards", { body: { text, customPrompt } });
          if (error) throw error;
          if (fcData?.cards) {
            const fcSetId = `guest-fc-${crypto.randomUUID()}`;
            const setNum = pdfSet.flashcardSets.length + 1;
            addGuestFlashcardSet(pdfSetId, { id: fcSetId, name: `Satz ${setNum}`, cards: fcData.cards });
            setCards(fcData.cards);
            setSelected({ pdfSetId, type: "flashcards", setId: fcSetId });
          }
        } else {
          setProgressPercent(40);
          const { data: mcData, error } = await supabase.functions.invoke("generate-mc-questions", { body: { text, customPrompt } });
          if (error) throw error;
          if (mcData?.questions) {
            const mcSetId = `guest-mc-${crypto.randomUUID()}`;
            const setNum = pdfSet.mcQuestionSets.length + 1;
            addGuestMcSet(pdfSetId, { id: mcSetId, name: `Satz ${setNum}`, questions: mcData.questions });
            setMcQuestions(mcData.questions);
            setSelected({ pdfSetId, type: "mc", setId: mcSetId });
          }
        }
      } else {
        const { data: pdfSet } = await supabase
          .from("pdf_sets")
          .select("extracted_text")
          .eq("id", pdfSetId)
          .single();
        if (!pdfSet?.extracted_text) throw new Error("Kein Text gefunden");

        const text = pdfSet.extracted_text;
        const table = type === "flashcards" ? "flashcard_sets" : "mc_question_sets";
        const { count } = await supabase.from(table).select("id", { count: "exact", head: true }).eq("pdf_set_id", pdfSetId);
        const setNum = (count || 0) + 1;

        if (type === "flashcards") {
          setProgressPercent(40);
          const { data: fcData, error } = await supabase.functions.invoke("generate-flashcards", { body: { text, customPrompt } });
          if (error) throw error;
          if (fcData?.cards) {
            const { data: fcSet, error: fcSetError } = await supabase.from("flashcard_sets").insert({ pdf_set_id: pdfSetId, name: `Satz ${setNum}` }).select("id").single();
            if (fcSetError) throw fcSetError;
            if (fcSet) {
              const rows = fcData.cards.map((c: Card) => ({ pdf_set_id: pdfSetId, flashcard_set_id: fcSet.id, question: c.question, answer: c.answer }));
              const { data: savedCards, error: saveError } = await supabase.from("flashcards").insert(rows).select("id, question, answer");
              if (saveError) throw saveError;
              setCards(savedCards);
              setCurrentCardIndex(0);
              setSelected({ pdfSetId, type: "flashcards", setId: fcSet.id });
            }
          }
        } else {
          setProgressPercent(40);
          const { data: mcData, error } = await supabase.functions.invoke("generate-mc-questions", { body: { text, customPrompt } });
          if (error) throw error;
          if (mcData?.questions) {
            const { data: mcSet } = await supabase.from("mc_question_sets").insert({ pdf_set_id: pdfSetId, name: `Satz ${setNum}` }).select("id").single();
            if (mcSet) {
              const rows = mcData.questions.map((q: McQuestion) => ({
                pdf_set_id: pdfSetId, mc_question_set_id: mcSet.id,
                question: q.question, options: q.options, correct_indices: q.correct_indices,
              }));
              await supabase.from("mc_questions").insert(rows);
              setMcQuestions(mcData.questions);
              setSelected({ pdfSetId, type: "mc", setId: mcSet.id });
            }
          }
        }
      }

      setProgressPercent(100);
      setRefreshTrigger((t) => t + 1);
      toast({ title: "Fertig", description: `Neue ${type === "flashcards" ? "Karteikarten" : "MC-Fragen"} generiert.` });
    } catch (e: any) {
      console.error(e);
      toast({ title: "Fehler", description: e.message || "Generierung fehlgeschlagen.", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setCards(null);
    setMcQuestions(null);
    setSelected(null);
    setProgressPercent(0);
  };

  const handleCorrection = async (correction: CorrectionData) => {
    if (correction.type === "flashcard" && cards && selected?.type === "flashcards") {
      const updatedCards = cards.map((c, i) =>
        i === currentCardIndex ? { ...c, question: correction.question, answer: correction.answer } : c
      );
      setCards(updatedCards);

      // Persist to DB for authenticated users
      if (!isGuest && selected.setId) {
        const { data: existingCards } = await supabase
          .from("flashcards")
          .select("id")
          .eq("flashcard_set_id", selected.setId);
        if (existingCards && existingCards[currentCardIndex]) {
          await supabase.from("flashcards").update({
            question: correction.question,
            answer: correction.answer,
          }).eq("id", existingCards[currentCardIndex].id);
        }
      }

      // Update guest data
      if (isGuest) {
        updateGuestCards(selected.pdfSetId, selected.setId, updatedCards);
      }

      toast({ title: "Korrigiert", description: "Die Karteikarte wurde automatisch korrigiert." });
    }

    if (correction.type === "mc" && mcQuestions && selected?.type === "mc") {
      const updatedQuestions = mcQuestions.map((q, i) =>
        i === currentMcIndex ? {
          question: correction.question,
          options: correction.options,
          correct_indices: correction.correct_indices,
        } : q
      );
      setMcQuestions(updatedQuestions);

      // Persist to DB for authenticated users
      if (!isGuest && selected.setId) {
        const { data: existingQs } = await supabase
          .from("mc_questions")
          .select("id")
          .eq("mc_question_set_id", selected.setId);
        if (existingQs && existingQs[currentMcIndex]) {
          await supabase.from("mc_questions").update({
            question: correction.question,
            options: correction.options,
            correct_indices: correction.correct_indices,
          }).eq("id", existingQs[currentMcIndex].id);
        }
      }

      // Update guest data
      if (isGuest) {
        const pdfSet = guestData.find((p) => p.id === selected.pdfSetId);
        if (pdfSet) {
          const mcSet = pdfSet.mcQuestionSets.find((s) => s.id === selected.setId);
          if (mcSet) {
            mcSet.questions[currentMcIndex] = {
              question: correction.question,
              options: correction.options,
              correct_indices: correction.correct_indices,
            };
          }
        }
      }

      toast({ title: "Korrigiert", description: "Die MC-Frage wurde automatisch korrigiert." });
    }
  };

  const handleSetComplete = () => {
    if (isGuest) {
      setShowAuthPrompt(true);
    }
  };

  const handleToggleBookmark = async (index: number) => {
    const card = cards?.[index];
    if (!card || !cards || !selected || isBookmarkSaving) return;
    const bookmarked = !card.bookmarked;
    const targetSetId = selected.setId;
    setIsBookmarkSaving(true);
    try {
      if (user) {
        if (!card.id) throw new Error("Karteikarte bitte erneut öffnen.");
        const { error } = bookmarked
          ? await supabase.from("flashcard_bookmarks").insert({ flashcard_id: card.id, user_id: user.id })
          : await supabase.from("flashcard_bookmarks").delete().eq("flashcard_id", card.id).eq("user_id", user.id);
        if (error) throw error;
      }
      const updatedCards = cards.map((item, i) => i === index ? { ...item, bookmarked } : item);
      if (isGuest) updateGuestCards(selected.pdfSetId, targetSetId, updatedCards);
      setCards(current => current === cards ? updatedCards : current);
    } catch {
      toast({ title: "Fehler", description: "Lesezeichen konnte nicht gespeichert werden. Bitte erneut versuchen.", variant: "destructive" });
    } finally {
      setIsBookmarkSaving(false);
    }
  };

  const hasContent = cards || mcQuestions;

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {isGuest && <GuestBanner />}
      <header className="h-20 flex items-center border-b border-border px-6 gap-4 shrink-0 z-50 bg-background">
        <img
          src={trick17Logo}
          alt="Trick17 Logo"
          className="w-14 h-14 cursor-pointer hover:opacity-80 transition-opacity"
          onClick={() => navigate("/")}
        />
        <span className="font-display font-semibold text-foreground text-lg cursor-pointer hover:opacity-80 transition-opacity" onClick={() => navigate("/")}>Trick17</span>
        {isGuest && (
          <div className="ml-auto">
            <Button size="sm" onClick={() => setShowAuthPrompt(true)}>
              Konto erstellen
            </Button>
          </div>
        )}
      </header>

      <SidebarProvider>
        <div className="flex-1 flex w-full overflow-hidden">
          {isGuest ? (
            <GuestSidebar
              selected={selected}
              onSelect={loadSubSet}
              onNewUpload={handleReset}
              onRegenerate={showRegenDialog}
            />
          ) : (
            <PdfSetSidebar
              selected={selected}
              onSelect={loadSubSet}
              onNewUpload={handleReset}
              onRegenerate={showRegenDialog}
              refreshTrigger={refreshTrigger}
            />
          )}

          <main className="flex-1 flex items-start justify-center px-4 py-8 overflow-y-auto">
            {hasContent ? (
              selected?.type === "flashcards" && cards ? (
                <FlashcardDeck
                  key={selected.setId}
                  cards={cards}
                  onReset={handleReset}
                  onIndexChange={setCurrentCardIndex}
                  onRegenerate={selected?.pdfSetId ? () => showRegenDialog(selected.pdfSetId, "flashcards") : undefined}
                  isRegenerating={isProcessing}
                  onSetComplete={handleSetComplete}
                  onToggleBookmark={handleToggleBookmark}
                  isBookmarkSaving={isBookmarkSaving}
                />
              ) : selected?.type === "mc" && mcQuestions ? (
                <McQuiz
                  questions={mcQuestions}
                  onReset={handleReset}
                  onIndexChange={setCurrentMcIndex}
                  onRegenerate={selected?.pdfSetId ? () => showRegenDialog(selected.pdfSetId, "mc") : undefined}
                  isRegenerating={isProcessing}
                  onSetComplete={handleSetComplete}
                />
              ) : (
                <div className="text-center text-muted-foreground">
                  <p>Wähle einen Karteikarten- oder MC-Fragen-Satz in der Seitenleiste.</p>
                </div>
              )
            ) : (
              <div className="w-full max-w-lg mx-auto">
                <div className="mb-8 text-center">
                  <div className="inline-flex items-center justify-center w-36 h-36 mb-4">
                    <img src={trick17Logo} alt="Trick17 Logo" className="w-36 h-36" />
                  </div>
                   <h1 className="text-3xl font-display font-bold text-foreground">
                    Trick17 – Study Card Creator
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

        <AiChat context={chatContext} hintTrigger={chatHintKey} onCorrection={handleCorrection} />
      </SidebarProvider>

      {/* Regenerate prompt dialog */}
      <Dialog open={!!regenDialog} onOpenChange={(open) => { if (!open) setRegenDialog(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">
              {regenDialog?.type === "flashcards" ? "Neue Karteikarten erstellen" : "Neue MC-Fragen erstellen"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-sm text-muted-foreground" htmlFor="regen-prompt">
                Optionale Anweisungen an die KI
              </label>
              <Textarea
                id="regen-prompt"
                value={regenPrompt}
                onChange={(e) => setRegenPrompt(e.target.value)}
                placeholder="z.B. 'Fokus auf Kapitel 3' oder 'Schwierigere Fragen'"
                className="min-h-[80px] text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setRegenDialog(null)}>
                Abbrechen
              </Button>
              <Button
                className="flex-1"
                onClick={() => regenDialog && handleRegenerate(regenDialog.pdfSetId, regenDialog.type, regenPrompt.trim() || undefined)}
              >
                Erstellen
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Auth prompt for guests */}
      <AuthPromptDialog
        open={showAuthPrompt}
        onOpenChange={setShowAuthPrompt}
        title="Konto erstellen"
        description="Erstelle ein kostenloses Konto, um deine Karteikarten und MC-Fragen dauerhaft zu speichern und jederzeit wieder darauf zugreifen zu können."
      />
    </div>
  );
};

export default Index;
