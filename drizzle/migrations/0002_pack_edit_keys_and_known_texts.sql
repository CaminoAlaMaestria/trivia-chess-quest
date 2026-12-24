CREATE TABLE public.pack_edit_keys (
  pack_id uuid PRIMARY KEY REFERENCES public.packs(id) ON DELETE CASCADE,
  key_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.pack_edit_keys TO service_role;
ALTER TABLE public.pack_edit_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Pack edit keys use server access" ON public.pack_edit_keys
  FOR SELECT TO anon, authenticated USING (false);

CREATE FUNCTION public.known_question_texts(_texts text[])
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT DISTINCT t
  FROM unnest(_texts) AS t
  WHERE EXISTS (
      SELECT 1 FROM public.pack_questions q
      WHERE btrim(q.pregunta) = t
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements_text(
             CASE WHEN jsonb_typeof(q.opciones) = 'array' THEN q.opciones ELSE '[]'::jsonb END
           ) o WHERE btrim(o) = t)
    )
    OR EXISTS (
      SELECT 1 FROM public.trivia_questions q
      WHERE btrim(q.pregunta) = t
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements_text(
             CASE WHEN jsonb_typeof(q.opciones) = 'array' THEN q.opciones ELSE '[]'::jsonb END
           ) o WHERE btrim(o) = t)
    );
$$;
REVOKE ALL ON FUNCTION public.known_question_texts(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.known_question_texts(text[]) TO service_role;