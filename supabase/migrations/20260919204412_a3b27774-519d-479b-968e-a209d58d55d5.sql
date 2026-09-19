ALTER TABLE public.tournament_rooms
ADD COLUMN is_public boolean NOT NULL DEFAULT false;

CREATE INDEX idx_tournament_rooms_public_lobby
ON public.tournament_rooms (created_at DESC)
WHERE is_public = true AND status = 'lobby';