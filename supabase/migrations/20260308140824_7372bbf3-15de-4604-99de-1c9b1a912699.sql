CREATE POLICY "Users can update own flashcard_sets"
ON public.flashcard_sets FOR UPDATE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM pdf_sets
  WHERE pdf_sets.id = flashcard_sets.pdf_set_id
  AND pdf_sets.user_id = auth.uid()
))
WITH CHECK (EXISTS (
  SELECT 1 FROM pdf_sets
  WHERE pdf_sets.id = flashcard_sets.pdf_set_id
  AND pdf_sets.user_id = auth.uid()
));

CREATE POLICY "Users can update own mc_question_sets"
ON public.mc_question_sets FOR UPDATE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM pdf_sets
  WHERE pdf_sets.id = mc_question_sets.pdf_set_id
  AND pdf_sets.user_id = auth.uid()
))
WITH CHECK (EXISTS (
  SELECT 1 FROM pdf_sets
  WHERE pdf_sets.id = mc_question_sets.pdf_set_id
  AND pdf_sets.user_id = auth.uid()
));