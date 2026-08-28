-- Remove unrestricted client INSERT paths; writes now go through server-side validated code (service role).
DROP POLICY IF EXISTS "Anyone can register a club" ON public.clubs;
DROP POLICY IF EXISTS "Anyone can submit a score" ON public.scores;
DROP POLICY IF EXISTS "Anyone can create a pack" ON public.packs;
DROP POLICY IF EXISTS "Anyone can add pack questions" ON public.pack_questions;

REVOKE INSERT ON public.clubs FROM anon, authenticated;
REVOKE INSERT ON public.scores FROM anon, authenticated;
REVOKE INSERT ON public.packs FROM anon, authenticated;
REVOKE INSERT ON public.pack_questions FROM anon, authenticated;

GRANT ALL ON public.clubs TO service_role;
GRANT ALL ON public.scores TO service_role;
GRANT ALL ON public.packs TO service_role;
GRANT ALL ON public.pack_questions TO service_role;

-- Storage: private bucket, no direct client access. Server issues signed URLs and performs uploads.
DROP POLICY IF EXISTS "Pack backgrounds readable" ON storage.objects;
DROP POLICY IF EXISTS "Pack backgrounds uploadable" ON storage.objects;

-- Validation triggers also enforced on UPDATE for defence in depth.
DROP TRIGGER IF EXISTS validate_club_update_trigger ON public.clubs;
CREATE TRIGGER validate_club_update_trigger BEFORE UPDATE ON public.clubs FOR EACH ROW EXECUTE FUNCTION public.validate_club();
DROP TRIGGER IF EXISTS validate_score_update_trigger ON public.scores;
CREATE TRIGGER validate_score_update_trigger BEFORE UPDATE ON public.scores FOR EACH ROW EXECUTE FUNCTION public.validate_score();
DROP TRIGGER IF EXISTS validate_pack_update_trigger ON public.packs;
CREATE TRIGGER validate_pack_update_trigger BEFORE UPDATE ON public.packs FOR EACH ROW EXECUTE FUNCTION public.validate_pack();
DROP TRIGGER IF EXISTS validate_pack_question_update_trigger ON public.pack_questions;
CREATE TRIGGER validate_pack_question_update_trigger BEFORE UPDATE ON public.pack_questions FOR EACH ROW EXECUTE FUNCTION public.validate_pack_question();