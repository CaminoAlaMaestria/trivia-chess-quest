CREATE TABLE public.clubs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text,
  country text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT clubs_name_len CHECK (char_length(btrim(name)) BETWEEN 2 AND 60),
  CONSTRAINT clubs_city_len CHECK (city IS NULL OR char_length(city) <= 60),
  CONSTRAINT clubs_country_len CHECK (country IS NULL OR char_length(country) <= 60)
);
CREATE UNIQUE INDEX clubs_name_unique ON public.clubs (lower(btrim(name)));

CREATE TABLE public.scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  player_name text NOT NULL,
  points integer NOT NULL,
  mode text NOT NULL DEFAULT 'partida',
  lang text NOT NULL DEFAULT 'es',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT scores_player_len CHECK (char_length(btrim(player_name)) BETWEEN 1 AND 40),
  CONSTRAINT scores_points_range CHECK (points >= 0 AND points <= 10000),
  CONSTRAINT scores_mode_valid CHECK (mode IN ('partida','torneo_bracket','torneo_liga')),
  CONSTRAINT scores_lang_valid CHECK (lang IN ('es','en'))
);
CREATE INDEX scores_club_idx ON public.scores (club_id);
CREATE INDEX scores_points_idx ON public.scores (points DESC);

GRANT SELECT, INSERT ON public.clubs TO anon, authenticated;
GRANT ALL ON public.clubs TO service_role;
GRANT SELECT, INSERT ON public.scores TO anon, authenticated;
GRANT ALL ON public.scores TO service_role;

ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clubs are publicly readable" ON public.clubs FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can register a club" ON public.clubs FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Scores are publicly readable" ON public.scores FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can submit a score" ON public.scores FOR INSERT TO anon, authenticated WITH CHECK (true);