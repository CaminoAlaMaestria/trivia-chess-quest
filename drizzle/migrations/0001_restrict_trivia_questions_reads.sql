DROP POLICY IF EXISTS "Trivia questions are publicly readable" ON public.trivia_questions;

CREATE POLICY "Visitors read visible trivia questions"
  ON public.trivia_questions
  FOR SELECT
  TO anon
  USING (hidden = false);

CREATE POLICY "Signed-in users read visible trivia questions, creators read all"
  ON public.trivia_questions
  FOR SELECT
  TO authenticated
  USING (
    hidden = false
    OR (select public.has_role((select auth.uid()), 'creator'::public.app_role))
  );