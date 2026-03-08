ALTER TABLE public.flashcard_sets ADD COLUMN deleted_at timestamptz DEFAULT NULL;
ALTER TABLE public.mc_question_sets ADD COLUMN deleted_at timestamptz DEFAULT NULL;