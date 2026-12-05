DROP POLICY IF EXISTS "Anyone can view documents" ON public.documents;
CREATE POLICY "Signed-in users can view documents" ON public.documents FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.documents FROM anon;