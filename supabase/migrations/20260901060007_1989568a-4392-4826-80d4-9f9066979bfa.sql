CREATE TABLE public.trivia_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  categoria text NOT NULL,
  nivel text NOT NULL DEFAULT 'iniciacion',
  pregunta text NOT NULL,
  opciones jsonb NOT NULL,
  correcta integer NOT NULL DEFAULT 0,
  base_key text,
  hidden boolean NOT NULL DEFAULT false,
  lang text NOT NULL DEFAULT 'es',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX trivia_questions_base_key_idx ON public.trivia_questions (base_key) WHERE base_key IS NOT NULL;

GRANT SELECT ON public.trivia_questions TO anon, authenticated;
GRANT ALL ON public.trivia_questions TO service_role;

ALTER TABLE public.trivia_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trivia questions are publicly readable"
ON public.trivia_questions FOR SELECT
TO anon, authenticated
USING (true);

CREATE OR REPLACE FUNCTION public.validate_trivia_question()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE n integer;
BEGIN
  NEW.pregunta := btrim(NEW.pregunta);
  NEW.categoria := btrim(NEW.categoria);
  NEW.base_key := nullif(btrim(coalesce(NEW.base_key, '')), '');
  NEW.updated_at := now();
  IF char_length(NEW.pregunta) < 5 OR char_length(NEW.pregunta) > 400 THEN
    RAISE EXCEPTION 'Invalid question';
  END IF;
  IF char_length(NEW.categoria) < 1 OR char_length(NEW.categoria) > 60 THEN
    RAISE EXCEPTION 'Invalid category';
  END IF;
  IF NEW.nivel NOT IN ('iniciacion','basico1','basico2','medio','avanzado','experto') THEN
    RAISE EXCEPTION 'Invalid level';
  END IF;
  IF NEW.lang NOT IN ('es','en') THEN
    RAISE EXCEPTION 'Invalid language';
  END IF;
  IF jsonb_typeof(NEW.opciones) <> 'array' THEN
    RAISE EXCEPTION 'Invalid options';
  END IF;
  n := jsonb_array_length(NEW.opciones);
  IF n < 2 OR n > 6 THEN
    RAISE EXCEPTION 'Invalid options count';
  END IF;
  IF NEW.correcta < 0 OR NEW.correcta >= n THEN
    RAISE EXCEPTION 'Invalid correct index';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_trivia_question_trigger
BEFORE INSERT ON public.trivia_questions
FOR EACH ROW EXECUTE FUNCTION public.validate_trivia_question();

CREATE TRIGGER validate_trivia_question_update_trigger
BEFORE UPDATE ON public.trivia_questions
FOR EACH ROW EXECUTE FUNCTION public.validate_trivia_question();