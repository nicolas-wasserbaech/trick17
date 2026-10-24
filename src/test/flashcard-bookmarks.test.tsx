// @vitest-environment happy-dom
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlashcardDeck } from "@/components/FlashcardDeck";

afterEach(cleanup);

const cards = [
  { id: "a", question: "Frage A", answer: "Antwort A" },
  { id: "b", question: "Frage B", answer: "Antwort B", bookmarked: true },
  { id: "c", question: "Frage C", answer: "Antwort C", bookmarked: true },
];

describe("Karteikarten-Lesezeichen", () => {
  it("marks the current original card", () => {
    const toggle = vi.fn();
    render(<FlashcardDeck cards={cards} onReset={() => {}} onToggleBookmark={toggle} />);
    fireEvent.click(screen.getByRole("button", { name: "Nächste Karte" }));
    fireEvent.click(screen.getByRole("button", { name: "Lesezeichen entfernen" }));
    expect(toggle).toHaveBeenCalledWith(1);
  });

  it("filters to bookmarks and reports original indices for the AI chat", () => {
    const change = vi.fn();
    render(<FlashcardDeck cards={cards} onReset={() => {}} onIndexChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Lesezeichen (2)" }));
    expect(change).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(change).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(change).toHaveBeenLastCalledWith(1);
  });

  it("handles removing the last bookmark without navigating to unmarked cards", () => {
    const change = vi.fn();
    const { rerender } = render(<FlashcardDeck cards={[cards[0], cards[1]]} onReset={() => {}} onIndexChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Lesezeichen (1)" }));
    change.mockClear();
    rerender(<FlashcardDeck cards={[cards[0], { ...cards[1], bookmarked: false }]} onReset={() => {}} onIndexChange={change} />);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Alle Karten (2)" }));
    expect(change).toHaveBeenLastCalledWith(0);
  });
});