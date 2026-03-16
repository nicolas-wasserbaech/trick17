
-- Create storage bucket for PDF files
INSERT INTO storage.buckets (id, name, public) VALUES ('pdfs', 'pdfs', false);

-- RLS policies for pdfs bucket
CREATE POLICY "Users can upload their own PDFs" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'pdfs' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can read their own PDFs" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'pdfs' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can delete their own PDFs" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'pdfs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Add pdf_file_path column to pdf_sets
ALTER TABLE public.pdf_sets ADD COLUMN pdf_file_path text;
