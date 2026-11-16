DROP POLICY IF EXISTS "Clubs are publicly readable" ON public.clubs;
DROP POLICY IF EXISTS "Scores are publicly readable" ON public.scores;
REVOKE SELECT ON public.clubs FROM anon, authenticated;
REVOKE SELECT ON public.scores FROM anon, authenticated;
GRANT ALL ON public.clubs TO service_role;
GRANT ALL ON public.scores TO service_role;
CREATE POLICY "Clubs use server access" ON public.clubs FOR SELECT TO anon, authenticated USING (false);
CREATE POLICY "Scores use server access" ON public.scores FOR SELECT TO anon, authenticated USING (false);