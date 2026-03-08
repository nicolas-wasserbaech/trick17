
-- Add DELETE RLS policies for flashcards and mc_questions
CREATE POLICY "Users can delete own flashcards"
ON public.flashcards
FOR DELETE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM pdf_sets
  WHERE pdf_sets.id = flashcards.pdf_set_id
  AND pdf_sets.user_id = auth.uid()
));

CREATE POLICY "Users can delete own mc_questions"
ON public.mc_questions
FOR DELETE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM pdf_sets
  WHERE pdf_sets.id = mc_questions.pdf_set_id
  AND pdf_sets.user_id = auth.uid()
));

-- Ensure cascade delete on foreign keys so deleting a set removes its children
ALTER TABLE public.flashcards
DROP CONSTRAINT IF EXISTS flashcards_flashcard_set_id_fkey,
ADD CONSTRAINT flashcards_flashcard_set_id_fkey
  FOREIGN KEY (flashcard_set_id) REFERENCES public.flashcard_sets(id) ON DELETE CASCADE;

ALTER TABLE public.flashcards
DROP CONSTRAINT IF EXISTS flashcards_pdf_set_id_fkey,
ADD CONSTRAINT flashcards_pdf_set_id_fkey
  FOREIGN KEY (pdf_set_id) REFERENCES public.pdf_sets(id) ON DELETE CASCADE;

ALTER TABLE public.mc_questions
DROP CONSTRAINT IF EXISTS mc_questions_mc_question_set_id_fkey,
ADD CONSTRAINT mc_questions_mc_question_set_id_fkey
  FOREIGN KEY (mc_question_set_id) REFERENCES public.mc_question_sets(id) ON DELETE CASCADE;

ALTER TABLE public.mc_questions
DROP CONSTRAINT IF EXISTS mc_questions_pdf_set_id_fkey,
ADD CONSTRAINT mc_questions_pdf_set_id_fkey
  FOREIGN KEY (pdf_set_id) REFERENCES public.pdf_sets(id) ON DELETE CASCADE;

ALTER TABLE public.flashcard_sets
DROP CONSTRAINT IF EXISTS flashcard_sets_pdf_set_id_fkey,
ADD CONSTRAINT flashcard_sets_pdf_set_id_fkey
  FOREIGN KEY (pdf_set_id) REFERENCES public.pdf_sets(id) ON DELETE CASCADE;

ALTER TABLE public.mc_question_sets
DROP CONSTRAINT IF EXISTS mc_question_sets_pdf_set_id_fkey,
ADD CONSTRAINT mc_question_sets_pdf_set_id_fkey
  FOREIGN KEY (pdf_set_id) REFERENCES public.pdf_sets(id) ON DELETE CASCADE;
