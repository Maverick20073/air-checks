DROP POLICY IF EXISTS "Signed-in users can view documents" ON public.documents;
DROP POLICY IF EXISTS "Anyone can view FAQs" ON public.faqs;
REVOKE SELECT ON public.faqs FROM anon;