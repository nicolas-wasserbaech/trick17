# Karteikarten-Steuerung per Pfeiltasten

## Ziel
Karteikarten sollen mit der Tastatur bedienbar sein:

| Tastendruck | Karte verdeckt | Karte aufgedeckt |
|---|---|---|
| Pfeil rechts | Karte aufdecken | Nächste Karte (verdeckt) |
| Pfeil links | Vorherige Karte (verdeckt) | Karte verdecken |

## Umsetzung

1. **Flip-Status anheben** (`src/components/Flashcard.tsx` + `FlashcardDeck.tsx`)
   - Der `flipped`-State wandert von `Flashcard` in `FlashcardDeck`, damit Tastatur und Deck die Logik teilen.
   - `Flashcard` erhält `flipped` und `onFlip` als Props (Klick dreht weiterhin um).
   - Beim Wechsel der Karte wird `flipped` auf `false` zurückgesetzt (neue Karten starten immer verdeckt).

2. **Tastatur-Listener** (`src/components/FlashcardDeck.tsx`)
   - Globaler `keydown`-Listener via `useEffect`:
     - `ArrowRight`: verdeckt → aufdecken; aufgedeckt → nächste Karte (falls vorhanden)
     - `ArrowLeft`: aufgedeckt → verdecken; verdeckt → vorherige Karte (falls vorhanden)
   - Ignoriert Eingaben, wenn Fokus in einem Textfeld/Textarea ist (z. B. KI-Chat, Umbenennen), damit Tippen nicht gestört wird.
   - Klick-Verhalten bleibt unverändert.

## Technische Details
- Keine neuen Abhängigkeiten; nur React-State und ein `keydown`-Listener.
- Kein Eingriff in DB, Edge-Functions oder andere Modi (MC-Fragen, Übersicht).
