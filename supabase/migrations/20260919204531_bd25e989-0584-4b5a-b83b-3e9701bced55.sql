CREATE POLICY "Tournament rooms use server access"
ON public.tournament_rooms
FOR SELECT
TO anon, authenticated
USING (false);

CREATE POLICY "Tournament players use server access"
ON public.tournament_players
FOR SELECT
TO anon, authenticated
USING (false);