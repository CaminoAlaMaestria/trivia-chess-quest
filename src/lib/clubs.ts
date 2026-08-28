import { supabase } from "@/integrations/supabase/client";

export interface Club {
  id: string;
  name: string;
  city: string | null;
  country: string | null;
}

export type ScoreMode = "partida" | "torneo_bracket" | "torneo_liga";

export interface ClubRanking {
  club: Club;
  total: number;
  best: number;
  players: number;
  entries: number;
}

export interface ScoreRow {
  id: string;
  club_id: string;
  player_name: string;
  points: number;
  mode: string;
  created_at: string;
}

export async function listClubs(): Promise<Club[]> {
  const { data, error } = await supabase
    .from("clubs")
    .select("id, name, city, country")
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function createClub(input: {
  name: string;
  city?: string;
  country?: string;
}): Promise<Club> {
  const { createClubFn } = await import("./writes.functions");
  return (await createClubFn({
    data: {
      name: input.name,
      city: input.city ?? null,
      country: input.country ?? null,
    },
  })) as Club;
}

export async function submitScore(input: {
  clubId: string;
  playerName: string;
  points: number;
  mode: ScoreMode;
  lang: string;
}): Promise<void> {
  const { submitScoreFn } = await import("./writes.functions");
  await submitScoreFn({ data: { ...input } });
}


export async function listScores(limit = 500): Promise<ScoreRow[]> {
  const { data, error } = await supabase
    .from("scores")
    .select("id, club_id, player_name, points, mode, created_at")
    .order("points", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export function buildClubRanking(clubs: Club[], scores: ScoreRow[]): ClubRanking[] {
  const byClub = new Map<string, ScoreRow[]>();
  for (const s of scores) {
    const list = byClub.get(s.club_id) ?? [];
    list.push(s);
    byClub.set(s.club_id, list);
  }
  return clubs
    .map((club) => {
      const rows = byClub.get(club.id) ?? [];
      return {
        club,
        total: rows.reduce((acc, r) => acc + r.points, 0),
        best: rows.reduce((acc, r) => Math.max(acc, r.points), 0),
        players: new Set(rows.map((r) => r.player_name.toLowerCase())).size,
        entries: rows.length,
      };
    })
    .filter((r) => r.entries > 0)
    .sort((a, b) => b.total - a.total || b.best - a.best);
}
