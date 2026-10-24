import { createContext, useContext, useState, ReactNode, useCallback } from "react";
import { Card } from "@/components/FlashcardDeck";
import { McQuestion } from "@/components/McQuiz";

export interface GuestPdfSet {
  id: string;
  name: string;
  extractedText: string;
  flashcardSets: { id: string; name: string; cards: Card[] }[];
  mcQuestionSets: { id: string; name: string; questions: McQuestion[] }[];
}

interface GuestContextType {
  isGuest: boolean;
  guestData: GuestPdfSet[];
  addGuestPdfSet: (set: GuestPdfSet) => void;
  addGuestFlashcardSet: (pdfSetId: string, fcSet: { id: string; name: string; cards: Card[] }) => void;
  addGuestMcSet: (pdfSetId: string, mcSet: { id: string; name: string; questions: McQuestion[] }) => void;
  clearGuestData: () => void;
  updateGuestCards: (pdfSetId: string, setId: string, cards: Card[]) => void;
  showAuthPrompt: boolean;
  setShowAuthPrompt: (v: boolean) => void;
}

const GuestContext = createContext<GuestContextType>({
  isGuest: false,
  guestData: [],
  addGuestPdfSet: () => {},
  addGuestFlashcardSet: () => {},
  addGuestMcSet: () => {},
  clearGuestData: () => {},
  updateGuestCards: () => {},
  showAuthPrompt: false,
  setShowAuthPrompt: () => {},
});

export const useGuest = () => useContext(GuestContext);

export function GuestProvider({ children }: { children: ReactNode }) {
  const [guestData, setGuestData] = useState<GuestPdfSet[]>([]);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  const addGuestPdfSet = useCallback((set: GuestPdfSet) => {
    setGuestData((prev) => [...prev, set]);
  }, []);

  const addGuestFlashcardSet = useCallback((pdfSetId: string, fcSet: { id: string; name: string; cards: Card[] }) => {
    setGuestData((prev) =>
      prev.map((p) =>
        p.id === pdfSetId ? { ...p, flashcardSets: [...p.flashcardSets, fcSet] } : p
      )
    );
  }, []);

  const addGuestMcSet = useCallback((pdfSetId: string, mcSet: { id: string; name: string; questions: McQuestion[] }) => {
    setGuestData((prev) =>
      prev.map((p) =>
        p.id === pdfSetId ? { ...p, mcQuestionSets: [...p.mcQuestionSets, mcSet] } : p
      )
    );
  }, []);

  const clearGuestData = useCallback(() => setGuestData([]), []);
  const updateGuestCards = useCallback((pdfSetId: string, setId: string, cards: Card[]) => {
    setGuestData(prev => prev.map(pdf => pdf.id === pdfSetId ? {
      ...pdf,
      flashcardSets: pdf.flashcardSets.map(set => set.id === setId ? { ...set, cards } : set),
    } : pdf));
  }, []);

  return (
    <GuestContext.Provider
      value={{
        isGuest: true,
        guestData,
        addGuestPdfSet,
        addGuestFlashcardSet,
        addGuestMcSet,
        clearGuestData,
        updateGuestCards,
        showAuthPrompt,
        setShowAuthPrompt,
      }}
    >
      {children}
    </GuestContext.Provider>
  );
}
