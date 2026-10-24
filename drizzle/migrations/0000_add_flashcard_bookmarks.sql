CREATE TABLE public.flashcard_bookmarks (
  flashcard_id uuid PRIMARY KEY REFERENCES public.flashcards(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.flashcard_bookmarks TO authenticated;
GRANT ALL ON public.flashcard_bookmarks TO service_role;
ALTER TABLE public.flashcard_bookmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their bookmarks" ON public.flashcard_bookmarks FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can bookmark their flashcards" ON public.flashcard_bookmarks FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.flashcards f JOIN public.pdf_sets p ON p.id = f.pdf_set_id WHERE f.id = flashcard_id AND p.user_id = auth.uid() AND p.deleted_at IS NULL));
CREATE POLICY "Users can remove their bookmarks" ON public.flashcard_bookmarks FOR DELETE TO authenticated USING (user_id = auth.uid());