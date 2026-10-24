# Architecture rules
- Store account flashcard bookmarks in a separate owner-scoped table referencing stable flashcard IDs, so marking cards does not require editing their generated content.
- Keep bookmark filtering inside FlashcardDeck and report original card indices to the page, so the AI chat always refers to the displayed card.