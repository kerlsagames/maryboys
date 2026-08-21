CREATE POLICY "Members can view smile pics"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'smile-pics');

CREATE POLICY "Members can upload smile pics"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'smile-pics' AND owner = auth.uid());

CREATE POLICY "Members can delete their own smile pics"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'smile-pics' AND owner = auth.uid());