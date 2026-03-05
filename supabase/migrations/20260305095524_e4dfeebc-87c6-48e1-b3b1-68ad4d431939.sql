
-- Create flashcard_sets table
CREATE TABLE public.flashcard_sets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pdf_set_id UUID NOT NULL REFERENCES public.pdf_sets(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Satz 1',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create mc_question_sets table
CREATE TABLE public.mc_question_sets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pdf_set_id UUID NOT NULL REFERENCES public.pdf_sets(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Satz 1',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add set references to existing tables
ALTER TABLE public.flashcards ADD COLUMN flashcard_set_id UUID REFERENCES public.flashcard_sets(id) ON DELETE CASCADE;
ALTER TABLE public.mc_questions ADD COLUMN mc_question_set_id UUID REFERENCES public.mc_question_sets(id) ON DELETE CASCADE;

-- Migrate existing data: create sets for each pdf_set_id group
INSERT INTO public.flashcard_sets (pdf_set_id, name)
SELECT DISTINCT pdf_set_id, 'Satz 1' FROM public.flashcards;

INSERT INTO public.mc_question_sets (pdf_set_id, name)
SELECT DISTINCT pdf_set_id, 'Satz 1' FROM public.mc_questions;

-- Link existing flashcards to their sets
UPDATE public.flashcards f
SET flashcard_set_id = fs.id
FROM public.flashcard_sets fs
WHERE f.pdf_set_id = fs.pdf_set_id;

-- Link existing mc_questions to their sets
UPDATE public.mc_questions m
SET mc_question_set_id = ms.id
FROM public.mc_question_sets ms
WHERE m.pdf_set_id = ms.pdf_set_id;

-- Enable RLS
ALTER TABLE public.flashcard_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mc_question_sets ENABLE ROW LEVEL SECURITY;

-- RLS policies for flashcard_sets
CREATE POLICY "Users can view own flashcard_sets" ON public.flashcard_sets
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.pdf_sets WHERE pdf_sets.id = flashcard_sets.pdf_set_id AND pdf_sets.user_id = auth.uid()));

CREATE POLICY "Users can insert own flashcard_sets" ON public.flashcard_sets
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.pdf_sets WHERE pdf_sets.id = flashcard_sets.pdf_set_id AND pdf_sets.user_id = auth.uid()));

CREATE POLICY "Users can delete own flashcard_sets" ON public.flashcard_sets
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.pdf_sets WHERE pdf_sets.id = flashcard_sets.pdf_set_id AND pdf_sets.user_id = auth.uid()));

-- RLS policies for mc_question_sets
CREATE POLICY "Users can view own mc_question_sets" ON public.mc_question_sets
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.pdf_sets WHERE pdf_sets.id = mc_question_sets.pdf_set_id AND pdf_sets.user_id = auth.uid()));

CREATE POLICY "Users can insert own mc_question_sets" ON public.mc_question_sets
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.pdf_sets WHERE pdf_sets.id = mc_question_sets.pdf_set_id AND pdf_sets.user_id = auth.uid()));

CREATE POLICY "Users can delete own mc_question_sets" ON public.mc_question_sets
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.pdf_sets WHERE pdf_sets.id = mc_question_sets.pdf_set_id AND pdf_sets.user_id = auth.uid()));
