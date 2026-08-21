CREATE POLICY "Members view club bet slips" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'bet-slips');
CREATE POLICY "Members upload their own bet slips" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'bet-slips' AND (storage.foldername(name))[1] = auth.uid()::text
  );
CREATE POLICY "Members delete their own bet slips" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'bet-slips' AND (storage.foldername(name))[1] = auth.uid()::text
  );