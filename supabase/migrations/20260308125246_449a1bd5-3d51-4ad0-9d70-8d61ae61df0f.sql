
-- Add soft-delete column to pdf_sets
ALTER TABLE public.pdf_sets
ADD COLUMN deleted_at timestamp with time zone DEFAULT NULL;

-- Add UPDATE policy so users can soft-delete/restore their own pdf_sets
CREATE POLICY "Users can update own pdf_sets"
ON public.pdf_sets
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
