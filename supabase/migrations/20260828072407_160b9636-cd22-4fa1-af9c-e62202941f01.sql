CREATE TABLE public.packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  lang text NOT NULL DEFAULT 'es',
  club_id uuid REFERENCES public.clubs(id) ON DELETE SET NULL,
  author_name text,
  source_type text NOT NULL DEFAULT 'texto',
  background_key text NOT NULL DEFAULT 'default',
  background_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pack_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_id uuid NOT NULL REFERENCES public.packs(id) ON DELETE CASCADE,
  categoria text NOT NULL DEFAULT 'Temático',
  nivel text NOT NULL DEFAULT 'iniciacion',
  pregunta text NOT NULL,
  opciones jsonb NOT NULL,
  correcta integer NOT NULL DEFAULT 0,
  orden integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX pack_questions_pack_id_idx ON public.pack_questions(pack_id);

GRANT SELECT, INSERT ON public.packs TO anon, authenticated;
GRANT SELECT, INSERT ON public.pack_questions TO anon, authenticated;
GRANT ALL ON public.packs TO service_role;
GRANT ALL ON public.pack_questions TO service_role;

ALTER TABLE public.packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pack_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Packs are publicly readable" ON public.packs FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can create a pack" ON public.packs FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Pack questions are publicly readable" ON public.pack_questions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can add pack questions" ON public.pack_questions FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.validate_pack()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.name := btrim(NEW.name);
  NEW.description := nullif(btrim(coalesce(NEW.description, '')), '');
  NEW.author_name := nullif(btrim(coalesce(NEW.author_name, '')), '');
  NEW.background_url := nullif(btrim(coalesce(NEW.background_url, '')), '');

  IF char_length(NEW.name) < 2 OR char_length(NEW.name) > 80 THEN
    RAISE EXCEPTION 'Invalid pack name';
  END IF;
  IF NEW.description IS NOT NULL AND char_length(NEW.description) > 400 THEN
    RAISE EXCEPTION 'Invalid description';
  END IF;
  IF NEW.author_name IS NOT NULL AND char_length(NEW.author_name) > 40 THEN
    RAISE EXCEPTION 'Invalid author name';
  END IF;
  IF NEW.lang NOT IN ('es', 'en') THEN
    RAISE EXCEPTION 'Invalid language';
  END IF;
  IF NEW.source_type NOT IN ('pgn','texto','pdf','imagen','video','ebook','web','html','manual') THEN
    RAISE EXCEPTION 'Invalid source type';
  END IF;
  IF NEW.background_key NOT IN ('default','pupitre','torneo','biblioteca','custom') THEN
    RAISE EXCEPTION 'Invalid background';
  END IF;
  IF NEW.background_url IS NOT NULL AND char_length(NEW.background_url) > 500 THEN
    RAISE EXCEPTION 'Invalid background url';
  END IF;
  IF NEW.club_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.clubs c WHERE c.id = NEW.club_id) THEN
    RAISE EXCEPTION 'Unknown club';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_pack_trigger BEFORE INSERT ON public.packs
FOR EACH ROW EXECUTE FUNCTION public.validate_pack();

CREATE OR REPLACE FUNCTION public.validate_pack_question()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  n integer;
BEGIN
  NEW.pregunta := btrim(NEW.pregunta);
  NEW.categoria := btrim(NEW.categoria);
  IF char_length(NEW.pregunta) < 5 OR char_length(NEW.pregunta) > 400 THEN
    RAISE EXCEPTION 'Invalid question';
  END IF;
  IF char_length(NEW.categoria) < 1 OR char_length(NEW.categoria) > 60 THEN
    RAISE EXCEPTION 'Invalid category';
  END IF;
  IF NEW.nivel NOT IN ('iniciacion','avanzado') THEN
    RAISE EXCEPTION 'Invalid level';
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

CREATE TRIGGER validate_pack_question_trigger BEFORE INSERT ON public.pack_questions
FOR EACH ROW EXECUTE FUNCTION public.validate_pack_question();