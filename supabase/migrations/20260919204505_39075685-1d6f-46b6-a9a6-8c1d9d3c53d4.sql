DROP POLICY IF EXISTS "Tournament rooms are publicly readable" ON public.tournament_rooms;
DROP POLICY IF EXISTS "Tournament players are publicly readable" ON public.tournament_players;

REVOKE SELECT ON public.tournament_rooms FROM anon, authenticated;
REVOKE SELECT ON public.tournament_players FROM anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.record_pack_answer(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_pack_answer(uuid, boolean) TO service_role;