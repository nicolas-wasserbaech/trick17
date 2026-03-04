
-- PDF sets table
CREATE TABLE public.pdf_sets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  extracted_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.pdf_sets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own pdf_sets" ON public.pdf_sets
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own pdf_sets" ON public.pdf_sets
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own pdf_sets" ON public.pdf_sets
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Flashcards table
CREATE TABLE public.flashcards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pdf_set_id UUID REFERENCES public.pdf_sets(id) ON DELETE CASCADE NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL
);

ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own flashcards" ON public.flashcards
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.pdf_sets WHERE id = pdf_set_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can insert own flashcards" ON public.flashcards
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.pdf_sets WHERE id = pdf_set_id AND user_id = auth.uid())
  );

-- MC questions table
CREATE TABLE public.mc_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pdf_set_id UUID REFERENCES public.pdf_sets(id) ON DELETE CASCADE NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]',
  correct_indices INTEGER[] NOT NULL DEFAULT '{}'
);

ALTER TABLE public.mc_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own mc_questions" ON public.mc_questions
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.pdf_sets WHERE id = pdf_set_id AND user_id = auth.uid())
  );

CREATE POLICY "Users can insert own mc_questions" ON public.mc_questions
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.pdf_sets WHERE id = pdf_set_id AND user_id = auth.uid())
  );
