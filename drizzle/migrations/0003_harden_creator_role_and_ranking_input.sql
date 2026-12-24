CREATE OR REPLACE FUNCTION public.assign_first_creator()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- The creator role is never handed out automatically: new accounts are plain users.
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.apuntar_resultado(p_nombre text, p_animal text, p_quesitos integer, p_puntos integer, p_tiempo integer, p_nivel text, p_lang text, p_club text DEFAULT NULL::text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_nombre text := btrim(coalesce(p_nombre, ''));
  v_club text := btrim(coalesce(p_club, ''));
BEGIN
  IF char_length(v_nombre) NOT BETWEEN 2 AND 40
     OR char_length(coalesce(p_animal, '')) NOT BETWEEN 1 AND 30
     OR p_quesitos IS NULL OR p_quesitos NOT BETWEEN 0 AND 6
     OR p_puntos IS NULL OR p_puntos NOT BETWEEN 0 AND 10000
     OR p_tiempo IS NULL OR p_tiempo NOT BETWEEN 1 AND 86400
     OR p_nivel IS NULL OR p_nivel NOT IN ('iniciacion','basico1','basico2','medio','avanzado','experto')
     OR p_lang IS NULL OR p_lang NOT IN ('es','en')
     OR char_length(v_club) > 60
  THEN
    RETURN;
  END IF;

  INSERT INTO public.ranking_individual (nombre, animal, quesitos, puntos, tiempo, nivel, lang)
  VALUES (v_nombre, p_animal, p_quesitos, p_puntos, p_tiempo, p_nivel, p_lang);

  IF char_length(v_club) >= 2 THEN
    INSERT INTO public.clubs (name)
    SELECT v_club
    WHERE NOT EXISTS (SELECT 1 FROM public.clubs c WHERE lower(btrim(c.name)) = lower(v_club))
    ON CONFLICT DO NOTHING;

    INSERT INTO public.scores (club_id, player_name, points, mode, lang)
    SELECT c.id, v_nombre, p_puntos, 'partida', p_lang
    FROM public.clubs c
    WHERE lower(btrim(c.name)) = lower(v_club)
    ORDER BY c.created_at
    LIMIT 1;
  END IF;
END;
$function$;