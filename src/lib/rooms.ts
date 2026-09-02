import { supabase } from "@/integrations/supabase/client";

export interface Room {
  id: string;
  code: string;
  host_name: string;
  format: string;
  pack_id: string | null;
  time_limit: number;
  difficulty: string;
  questions: number;
  seed: number;
  status: string;
  lang: string;
  club_id: string | null;
}

export interface RoomPlayer {
  id: string;
  room_id: string;
  name: string;
  client_id: string;
  points: number;
  correct: number;
  finished: boolean;
}

const ROOM_COLS =
  "id, code, host_name, format, pack_id, time_limit, difficulty, questions, seed, status, lang, club_id";
const PLAYER_COLS = "id, room_id, name, client_id, points, correct, finished";

/** Stable per-device id so a player keeps their seat after a refresh. */
export function clientId(): string {
  if (typeof window === "undefined") return "server";
  const key = "trivial-client-id";
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(key, id);
  }
  return id;
}

export async function getRoomByCode(code: string): Promise<Room | null> {
  const { data, error } = await supabase
    .from("tournament_rooms")
    .select(ROOM_COLS)
    .eq("code", code.trim().toUpperCase())
    .maybeSingle();
  if (error) throw error;
  return (data as Room | null) ?? null;
}

export async function getRoom(id: string): Promise<Room | null> {
  const { data, error } = await supabase
    .from("tournament_rooms")
    .select(ROOM_COLS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as Room | null) ?? null;
}

export async function listRoomPlayers(roomId: string): Promise<RoomPlayer[]> {
  const { data, error } = await supabase
    .from("tournament_players")
    .select(PLAYER_COLS)
    .eq("room_id", roomId)
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as RoomPlayer[];
}

export async function createRoom(input: {
  hostName: string;
  format: string;
  packId?: string | null;
  timeLimit: number;
  difficulty: string;
  questions: number;
  lang: string;
  clubId?: string | null;
}): Promise<{ room: Room; player: RoomPlayer }> {
  const { createRoomFn } = await import("./writes.functions");
  return (await createRoomFn({ data: { ...input, clientId: clientId() } })) as {
    room: Room;
    player: RoomPlayer;
  };
}

export async function joinRoom(code: string, name: string): Promise<{ room: Room; player: RoomPlayer }> {
  const { joinRoomFn } = await import("./writes.functions");
  return (await joinRoomFn({ data: { code, name, clientId: clientId() } })) as {
    room: Room;
    player: RoomPlayer;
  };
}

export async function startRoom(roomId: string): Promise<void> {
  const { startRoomFn } = await import("./writes.functions");
  await startRoomFn({ data: { roomId, clientId: clientId() } });
}

export async function submitRoomResult(input: {
  roomId: string;
  points: number;
  correct: number;
}): Promise<void> {
  const { submitRoomResultFn } = await import("./writes.functions");
  await submitRoomResultFn({ data: { ...input, clientId: clientId() } });
}
