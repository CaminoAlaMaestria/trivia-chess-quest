ALTER TABLE public.trivia_questions
  ADD COLUMN IF NOT EXISTS fen text,
  ADD COLUMN IF NOT EXISTS solucion text;