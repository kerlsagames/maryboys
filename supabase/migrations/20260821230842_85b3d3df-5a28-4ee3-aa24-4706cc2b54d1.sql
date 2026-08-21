CREATE POLICY "Members can view profile pics"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'profile-pics');

CREATE POLICY "Members can upload own profile pic or admins any"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'profile-pics'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  )
);

CREATE POLICY "Members can update own profile pic or admins any"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'profile-pics'
  AND (
    owner = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  )
)
WITH CHECK (
  bucket_id = 'profile-pics'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  )
);

CREATE POLICY "Members can delete own profile pic or admins any"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'profile-pics'
  AND (
    owner = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  )
);