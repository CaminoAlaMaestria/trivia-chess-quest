ALTER TABLE public.pack_questions
  ADD COLUMN IF NOT EXISTS fen text,
  ADD COLUMN IF NOT EXISTS solucion text,
  ADD COLUMN IF NOT EXISTS en_trivial boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.validate_pack_question()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  n integer;
BEGIN
  NEW.pregunta := btrim(NEW.pregunta);
  NEW.categoria := btrim(NEW.categoria);
  NEW.fen := nullif(btrim(coalesce(NEW.fen, '')), '');
  NEW.solucion := nullif(btrim(coalesce(NEW.solucion, '')), '');
  IF char_length(NEW.pregunta) < 5 OR char_length(NEW.pregunta) > 400 THEN
    RAISE EXCEPTION 'Invalid question';
  END IF;
  IF char_length(NEW.categoria) < 1 OR char_length(NEW.categoria) > 60 THEN
    RAISE EXCEPTION 'Invalid category';
  END IF;
  IF NEW.nivel NOT IN ('iniciacion','basico1','basico2','medio','avanzado','experto') THEN
    RAISE EXCEPTION 'Invalid level';
  END IF;
  IF NEW.fen IS NOT NULL AND char_length(NEW.fen) > 120 THEN
    RAISE EXCEPTION 'Invalid fen';
  END IF;
  IF NEW.solucion IS NOT NULL AND char_length(NEW.solucion) > 20 THEN
    RAISE EXCEPTION 'Invalid solution';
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
$function$;