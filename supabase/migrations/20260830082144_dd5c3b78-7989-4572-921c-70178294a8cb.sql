ALTER TABLE public.pack_questions
  ADD COLUMN IF NOT EXISTS intentos integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS aciertos integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.record_pack_answer(_question_id uuid, _correct boolean)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.pack_questions
     SET intentos = intentos + 1,
         aciertos = aciertos + CASE WHEN _correct THEN 1 ELSE 0 END
   WHERE id = _question_id;
$$;

REVOKE ALL ON FUNCTION public.record_pack_answer(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_pack_answer(uuid, boolean) TO service_role;