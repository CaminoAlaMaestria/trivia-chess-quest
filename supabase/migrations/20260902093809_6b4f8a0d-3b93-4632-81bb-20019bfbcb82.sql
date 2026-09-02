ALTER TABLE public.packs ADD COLUMN IF NOT EXISTS nivel text NOT NULL DEFAULT 'iniciacion';

CREATE TABLE public.tournament_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  host_name text NOT NULL,
  format text NOT NULL DEFAULT 'liga',
  pack_id uuid REFERENCES public.packs(id) ON DELETE SET NULL,
  time_limit integer NOT NULL DEFAULT 0,
  difficulty text NOT NULL DEFAULT 'normal',
  questions integer NOT NULL DEFAULT 10,
  seed integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'lobby',
  lang text NOT NULL DEFAULT 'es',
  club_id uuid REFERENCES public.clubs(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tournament_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.tournament_rooms(id) ON DELETE CASCADE,
  name text NOT NULL,
  client_id text NOT NULL,
  points integer NOT NULL DEFAULT 0,
  correct integer NOT NULL DEFAULT 0,
  finished boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, client_id)
);

GRANT SELECT ON public.tournament_rooms TO anon, authenticated;
GRANT ALL ON public.tournament_rooms TO service_role;
GRANT SELECT ON public.tournament_players TO anon, authenticated;
GRANT ALL ON public.tournament_players TO service_role;

ALTER TABLE public.tournament_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tournament rooms are publicly readable" ON public.tournament_rooms FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Tournament players are publicly readable" ON public.tournament_players FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER update_tournament_rooms_updated_at BEFORE UPDATE ON public.tournament_rooms
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_tournament_players_updated_at BEFORE UPDATE ON public.tournament_players
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_tournament_players_room ON public.tournament_players(room_id);

ALTER TABLE public.tournament_rooms REPLICA IDENTITY FULL;
ALTER TABLE public.tournament_players REPLICA IDENTITY FULL;