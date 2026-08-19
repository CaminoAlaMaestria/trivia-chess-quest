-- Ensure no update/delete privileges exist for public roles
REVOKE UPDATE, DELETE, TRUNCATE ON public.clubs FROM anon, authenticated;
REVOKE UPDATE, DELETE, TRUNCATE ON public.scores FROM anon, authenticated;
GRANT ALL ON public.clubs TO service_role;
GRANT ALL ON public.scores TO service_role;

-- Validation for clubs
CREATE OR REPLACE FUNCTION public.validate_club()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.name := btrim(NEW.name);
  NEW.city := nullif(btrim(coalesce(NEW.city, '')), '');
  NEW.country := nullif(btrim(coalesce(NEW.country, '')), '');

  IF char_length(NEW.name) < 2 OR char_length(NEW.name) > 80 THEN
    RAISE EXCEPTION 'Invalid club name';
  END IF;
  IF NEW.city IS NOT NULL AND char_length(NEW.city) > 80 THEN
    RAISE EXCEPTION 'Invalid city';
  END IF;
  IF NEW.country IS NOT NULL AND char_length(NEW.country) > 80 THEN
    RAISE EXCEPTION 'Invalid country';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_club_trigger ON public.clubs;
CREATE TRIGGER validate_club_trigger
BEFORE INSERT ON public.clubs
FOR EACH ROW EXECUTE FUNCTION public.validate_club();

CREATE UNIQUE INDEX IF NOT EXISTS clubs_unique_name_city
  ON public.clubs (lower(name), lower(coalesce(city, '')));

-- Validation for scores
CREATE OR REPLACE FUNCTION public.validate_score()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.player_name := btrim(NEW.player_name);

  IF char_length(NEW.player_name) < 2 OR char_length(NEW.player_name) > 40 THEN
    RAISE EXCEPTION 'Invalid player name';
  END IF;
  IF NEW.points < 0 OR NEW.points > 10000 THEN
    RAISE EXCEPTION 'Invalid points';
  END IF;
  IF NEW.mode NOT IN ('partida', 'torneo_bracket', 'torneo_liga') THEN
    RAISE EXCEPTION 'Invalid mode';
  END IF;
  IF NEW.lang NOT IN ('es', 'en') THEN
    RAISE EXCEPTION 'Invalid language';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.clubs c WHERE c.id = NEW.club_id) THEN
    RAISE EXCEPTION 'Unknown club';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_score_trigger ON public.scores;
CREATE TRIGGER validate_score_trigger
BEFORE INSERT ON public.scores
FOR EACH ROW EXECUTE FUNCTION public.validate_score();