// Server-side validated writes. All client-facing mutations go through here so
// anonymous users cannot write arbitrary rows directly via the Data API.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const BUCKET = "pack-backgrounds";

function str(value: unknown, min: number, max: number, label: string): string {
  const v = String(value ?? "").trim();
  if (v.length < min || v.length > max) throw new Error(`Invalid ${label}`);
  return v;
}

function optStr(value: unknown, max: number, label: string): string | null {
  const v = String(value ?? "").trim();
  if (!v) return null;
  if (v.length > max) throw new Error(`Invalid ${label}`);
  return v;
}

function lang(value: unknown): "es" | "en" {
  return value === "en" ? "en" : "es";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuid(value: unknown, label: string): string {
  const v = String(value ?? "");
  if (!UUID.test(v)) throw new Error(`Invalid ${label}`);
  return v;
}

export async function createClubServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const name = str(i["name"], 2, 80, "club name");
  const city = optStr(i["city"], 80, "city");
  const country = optStr(i["country"], 80, "country");

  const { data: existing } = await supabaseAdmin
    .from("clubs")
    .select("id, name, city, country")
    .ilike("name", name)
    .limit(1)
    .maybeSingle();
  if (existing) return existing;

  const { data, error } = await supabaseAdmin
    .from("clubs")
    .insert({ name, city, country })
    .select("id, name, city, country")
    .single();
  if (error) throw new Error("Could not create club");
  return data;
}

export async function submitScoreServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const club_id = uuid(i["clubId"], "club");
  const player_name = str(i["playerName"], 2, 40, "player name");
  const mode = String(i["mode"] ?? "partida");
  if (!["partida", "torneo_bracket", "torneo_liga"].includes(mode)) {
    throw new Error("Invalid mode");
  }
  // Tournament scores are ten points per correct answer plus a placement bonus,
  // so they stay far below the cap of a full board game.
  const cap = mode === "partida" ? 10000 : 1500;
  const points = Math.max(0, Math.min(cap, Math.round(Number(i["points"]) || 0)));

  const { error } = await supabaseAdmin
    .from("scores")
    .insert({ club_id, player_name, points, mode, lang: lang(i["lang"]) });
  if (error) throw new Error("Could not submit score");
  return { ok: true as const };
}

export async function uploadBackgroundServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const mime = String(i["mime"] ?? "image/jpeg");
  if (!/^image\/(jpeg|png|webp|gif)$/.test(mime)) throw new Error("Invalid image type");
  const base64 = String(i["fileBase64"] ?? "");
  if (!base64 || base64.length > 8_000_000) throw new Error("Invalid image");
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  if (bytes.byteLength > 5_000_000) throw new Error("Image too large");

  const ext = mime.split("/")[1]!.replace("jpeg", "jpg");
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: mime, upsert: false });
  if (error) throw new Error("Could not upload background");
  return { path };
}

export async function signBackgroundServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const path = String(i["path"] ?? "");
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/i.test(path)) throw new Error("Invalid path");

  const { data: pack } = await supabaseAdmin
    .from("packs")
    .select("id")
    .eq("background_url", path)
    .limit(1)
    .maybeSingle();
  if (!pack) throw new Error("Unknown background");

  // Short-lived link: it stops working minutes after it is issued.
  const { data } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, 5 * 60);
  return { url: data?.signedUrl ?? null };
}

const LEVELS = ["iniciacion", "basico1", "basico2", "medio", "avanzado", "experto"];

function normalizeQuestions(input: unknown) {
  const rawQuestions = Array.isArray(input) ? (input as unknown[]) : [];
  if (rawQuestions.length === 0 || rawQuestions.length > 400) throw new Error("Invalid questions");
  return rawQuestions.map((raw) => {
    const q = raw as Record<string, unknown>;
    const opciones = (Array.isArray(q["opciones"]) ? q["opciones"] : [])
      .map((o) => String(o).trim().slice(0, 200))
      .filter(Boolean);
    if (opciones.length < 2 || opciones.length > 6) throw new Error("Invalid options");
    const correcta = Math.round(Number(q["correcta"]) || 0);
    if (correcta < 0 || correcta >= opciones.length) throw new Error("Invalid correct index");
    const nivelRaw = String(q["nivel"] ?? "iniciacion");
    const fen = optStr(q["fen"], 120, "fen");
    const solucion = optStr(q["solucion"], 20, "solution");
    const rawId = String(q["id"] ?? "");
    return {
      id: UUID.test(rawId) ? rawId : null,
      categoria: optStr(q["categoria"], 60, "category") ?? "Temático",
      nivel: LEVELS.includes(nivelRaw) ? nivelRaw : "iniciacion",
      pregunta: str(q["pregunta"], 5, 400, "question"),
      opciones,
      correcta,
      fen,
      solucion,
      en_trivial: q["en_trivial"] === true,
    };
  });
}

function packFields(i: Record<string, unknown>) {
  const source_type = String(i["sourceType"] ?? "texto");
  if (
    !["pgn", "texto", "pdf", "imagen", "video", "ebook", "web", "html", "manual"].includes(
      source_type,
    )
  ) {
    throw new Error("Invalid source type");
  }
  const background_key = String(i["backgroundKey"] ?? "default");
  if (!["default", "pupitre", "torneo", "biblioteca", "custom"].includes(background_key)) {
    throw new Error("Invalid background");
  }
  const nivel = String(i["nivel"] ?? "");
  if (!LEVELS.includes(nivel)) throw new Error("Invalid pack level");
  return {
    nivel,
    name: str(i["name"], 2, 80, "pack name"),
    description: optStr(i["description"], 400, "description"),
    author_name: optStr(i["authorName"], 40, "author name"),
    source_type,
    background_key,
    background_url: optStr(i["backgroundPath"], 500, "background url"),
    club_id: i["clubId"] ? uuid(i["clubId"], "club") : null,
    lang: lang(i["lang"]),
  };
}

const PACK_COLS =
  "id, name, description, lang, nivel, club_id, author_name, source_type, background_key, background_url, created_at";

async function sha256Hex(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A pack may be changed or deleted only by the creator, or by whoever holds the
 * edit key handed out when the pack was created.
 */
async function assertPackEditor(packId: string, editKey: unknown, isCreator: boolean) {
  if (isCreator) return;
  const key = String(editKey ?? "");
  if (key.length < 32 || key.length > 128) throw new Error("Not allowed");
  const { data } = await supabaseAdmin
    .from("pack_edit_keys")
    .select("key_hash")
    .eq("pack_id", packId)
    .maybeSingle();
  if (!data || data.key_hash !== (await sha256Hex(key))) throw new Error("Not allowed");
}

export async function createPackServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const fields = packFields(i);
  const questions = normalizeQuestions(i["questions"]);

  const { data, error } = await supabaseAdmin
    .from("packs")
    .insert(fields)
    .select(PACK_COLS)
    .single();
  if (error || !data) throw new Error("Could not create pack");

  const rows = questions.map(({ id: _ignored, ...q }, index) => ({
    ...q,
    pack_id: data.id,
    orden: index,
  }));
  const { error: qError } = await supabaseAdmin.from("pack_questions").insert(rows);
  if (qError) {
    await supabaseAdmin.from("packs").delete().eq("id", data.id);
    throw new Error("Could not create pack questions");
  }
  const editKey = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
  const { error: kError } = await supabaseAdmin
    .from("pack_edit_keys")
    .insert({ pack_id: data.id, key_hash: await sha256Hex(editKey) });
  return { ...data, edit_key: kError ? null : editKey };
}

export async function updatePackServer(input: unknown, isCreator: boolean) {
  const i = input as Record<string, unknown>;
  const id = uuid(i["id"], "pack");
  await assertPackEditor(id, i["editKey"], isCreator);
  const fields = packFields(i);
  const questions = normalizeQuestions(i["questions"]);

  const { data, error } = await supabaseAdmin
    .from("packs")
    .update(fields)
    .eq("id", id)
    .select(PACK_COLS)
    .single();
  if (error || !data) throw new Error("Could not update pack");

  const { data: previous } = await supabaseAdmin
    .from("pack_questions")
    .select("id, intentos, aciertos")
    .eq("pack_id", id);
  const stats = new Map(
    (previous ?? []).map((r) => [r.id, { intentos: r.intentos ?? 0, aciertos: r.aciertos ?? 0 }]),
  );
  const oldIds = (previous ?? []).map((r) => r.id);

  // Insert the new rows FIRST (with fresh ids) so a failure never leaves the
  // pack without questions; only then remove the previous ones.
  const rows = questions.map(({ id: qid, ...q }, index) => {
    const prev = qid ? stats.get(qid) : undefined;
    return {
      ...q,
      id: crypto.randomUUID(),
      intentos: prev?.intentos ?? 0,
      aciertos: prev?.aciertos ?? 0,
      pack_id: id,
      orden: index,
    };
  });
  const { error: qError } = await supabaseAdmin.from("pack_questions").insert(rows);
  if (qError) throw new Error("Could not update pack questions");

  if (oldIds.length) {
    await supabaseAdmin.from("pack_questions").delete().in("id", oldIds);
  }
  return data;

}

export async function deletePackServer(input: unknown, isCreator: boolean) {
  const i = input as Record<string, unknown>;
  const id = uuid(i["id"], "pack");
  await assertPackEditor(id, i["editKey"], isCreator);
  const { data: pack } = await supabaseAdmin
    .from("packs")
    .select("background_url")
    .eq("id", id)
    .maybeSingle();
  await supabaseAdmin.from("pack_questions").delete().eq("pack_id", id);
  const { error } = await supabaseAdmin.from("packs").delete().eq("id", id);
  if (error) throw new Error("Could not delete pack");

  // Remove the pack's own background image too, unless another pack still uses it.
  const path = pack?.background_url ?? "";
  if (/^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/i.test(path)) {
    const { count } = await supabaseAdmin
      .from("packs")
      .select("id", { count: "exact", head: true })
      .eq("background_url", path);
    if ((count ?? 0) === 0) await supabaseAdmin.storage.from(BUCKET).remove([path]);
  }
  return { ok: true as const };
}


export async function recordPackAnswerServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const questionId = uuid(i["questionId"], "question");
  const correct = i["correct"] === true;
  const { error } = await supabaseAdmin.rpc("record_pack_answer", {
    _question_id: questionId,
    _correct: correct,
  });
  if (error) throw new Error("Could not record answer");
  return { ok: true as const };
}

export async function saveTriviaQuestionServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const opciones = (Array.isArray(i["opciones"]) ? i["opciones"] : [])
    .map((o) => String(o).trim().slice(0, 200))
    .filter(Boolean);
  if (opciones.length < 2 || opciones.length > 6) throw new Error("Invalid options");
  const correcta = Math.round(Number(i["correcta"]) || 0);
  if (correcta < 0 || correcta >= opciones.length) throw new Error("Invalid correct index");
  const nivelRaw = String(i["nivel"] ?? "iniciacion");
  const row = {
    categoria: optStr(i["categoria"], 60, "category") ?? "historia",
    nivel: LEVELS.includes(nivelRaw) ? nivelRaw : "iniciacion",
    pregunta: str(i["pregunta"], 5, 400, "question"),
    opciones,
    correcta,
    hidden: i["hidden"] === true,
    base_key: optStr(i["baseKey"], 200, "base key"),
    fen: optStr(i["fen"], 120, "fen") ?? null,
    solucion: optStr(i["solucion"], 20, "solution") ?? null,
  };

  const rawId = String(i["id"] ?? "");
  if (UUID.test(rawId)) {
    const { data, error } = await supabaseAdmin
      .from("trivia_questions")
      .update(row)
      .eq("id", rawId)
      .select("id")
      .single();
    if (error || !data) throw new Error("Could not save question");
    return { id: data.id };
  }

  if (row.base_key) {
    const { data: existing } = await supabaseAdmin
      .from("trivia_questions")
      .select("id")
      .eq("base_key", row.base_key)
      .maybeSingle();
    if (existing) {
      const { data, error } = await supabaseAdmin
        .from("trivia_questions")
        .update(row)
        .eq("id", existing.id)
        .select("id")
        .single();
      if (error || !data) throw new Error("Could not save question");
      return { id: data.id };
    }
  }

  const { data, error } = await supabaseAdmin
    .from("trivia_questions")
    .insert(row)
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not save question");
  return { id: data.id };
}

export async function deleteTriviaQuestionServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const id = uuid(i["id"], "question");
  const { error } = await supabaseAdmin.from("trivia_questions").delete().eq("id", id);
  if (error) throw new Error("Could not delete question");
  return { ok: true as const };
}

const ROOM_COLS =
  "id, code, host_name, format, pack_id, time_limit, difficulty, questions, seed, status, lang, club_id, is_public";
const ROOM_PLAYER_COLS = "id, room_id, name, client_id, points, correct, finished, ms_total";

interface RoomRow {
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
  is_public: boolean;
}

interface RoomPlayerRow {
  id: string;
  room_id: string;
  name: string;
  client_id: string;
  points: number;
  correct: number;
  finished: boolean;
  ms_total: number;
}

/** The device id is each player's credential: it never leaves the server. */
function publicPlayer(row: RoomPlayerRow, viewerClientId: string) {
  const { client_id, ...rest } = row;
  return { ...rest, is_me: client_id === viewerClientId };
}

function difficulty(value: unknown): "facil" | "normal" | "dificil" {
  const v = String(value ?? "normal");
  return v === "facil" || v === "dificil" ? v : "normal";
}

function clientToken(value: unknown): string {
  const v = String(value ?? "").trim();
  if (v.length < 8 || v.length > 64) throw new Error("Invalid client");
  return v;
}

function roomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  // Unpredictable codes: 32 symbols divide 256 evenly, so there is no bias.
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

export async function createRoomServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const host_name = str(i["hostName"], 2, 40, "player name");
  const client_id = clientToken(i["clientId"]);
  const format = String(i["format"] ?? "liga") === "bracket" ? "bracket" : "liga";
  const questions = Math.max(3, Math.min(30, Math.round(Number(i["questions"]) || 10)));
  const time_limit = Math.max(0, Math.min(120, Math.round(Number(i["timeLimit"]) || 0)));

  let room: RoomRow | null = null;
  for (let attempt = 0; attempt < 6 && !room; attempt++) {
    const { data, error } = await supabaseAdmin
      .from("tournament_rooms")
      .insert({
        code: roomCode(),
        host_name,
        format,
        questions,
        time_limit,
        difficulty: difficulty(i["difficulty"]),
        seed: Math.floor(Math.random() * 2_000_000_000),
        pack_id: i["packId"] ? uuid(i["packId"], "pack") : null,
        club_id: i["clubId"] ? uuid(i["clubId"], "club") : null,
        lang: lang(i["lang"]),
        status: "lobby",
        is_public: i["isPublic"] === true,
      })
      .select(ROOM_COLS)
      .single();
    if (!error && data) room = data as RoomRow;
  }
  if (!room) throw new Error("Could not create room");

  const { data: player, error: pError } = await supabaseAdmin
    .from("tournament_players")
    .insert({ room_id: room.id, name: host_name, client_id })
    .select(ROOM_PLAYER_COLS)
    .single();
  if (pError || !player) throw new Error("Could not join room");
  return { room, player: publicPlayer(player, client_id) };
}

export async function listPublicRoomsServer() {
  const { data: rooms, error } = await supabaseAdmin
    .from("tournament_rooms")
    .select(ROOM_COLS)
    .eq("is_public", true)
    .eq("status", "lobby")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw new Error("Could not list rooms");
  if (!rooms?.length) return [];

  const ids = rooms.map((room) => room.id);
  const { data: players } = await supabaseAdmin
    .from("tournament_players")
    .select("room_id")
    .in("room_id", ids);
  const counts = new Map<string, number>();
  for (const player of players ?? []) {
    counts.set(player.room_id, (counts.get(player.room_id) ?? 0) + 1);
  }
  return rooms.map((room) => ({ ...room, player_count: counts.get(room.id) ?? 0 }));
}

async function isRoomMember(roomId: string, client_id: string) {
  const { data: member } = await supabaseAdmin
    .from("tournament_players")
    .select("id")
    .eq("room_id", roomId)
    .eq("client_id", client_id)
    .maybeSingle();
  return Boolean(member);
}

export async function getRoomServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const roomId = uuid(i["roomId"], "room");
  if (!(await isRoomMember(roomId, clientToken(i["clientId"])))) return null;
  const { data, error } = await supabaseAdmin
    .from("tournament_rooms")
    .select(ROOM_COLS)
    .eq("id", roomId)
    .maybeSingle();
  if (error) throw new Error("Could not get room");
  return data;
}

export async function listRoomPlayersServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const roomId = uuid(i["roomId"], "room");
  const viewer = clientToken(i["clientId"]);
  if (!(await isRoomMember(roomId, viewer))) return [];
  const { data, error } = await supabaseAdmin
    .from("tournament_players")
    .select(ROOM_PLAYER_COLS)
    .eq("room_id", roomId)
    .order("created_at");
  if (error) throw new Error("Could not list players");
  return (data ?? []).map((row) => publicPlayer(row, viewer));
}

export async function joinRoomServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const name = str(i["name"], 2, 40, "player name");
  const client_id = clientToken(i["clientId"]);
  const rawRoomId = String(i["roomId"] ?? "");
  const roomId = UUID.test(rawRoomId) ? rawRoomId : null;
  const code = roomId ? null : str(i["code"], 4, 8, "code").toUpperCase();

  let roomQuery = supabaseAdmin.from("tournament_rooms").select(ROOM_COLS);
  roomQuery = roomId
    ? roomQuery.eq("id", roomId).eq("is_public", true)
    : roomQuery.eq("code", code ?? "");
  const { data: room } = await roomQuery.maybeSingle();
  if (!room) throw new Error("Room not found");
  if (room.status !== "lobby") throw new Error("Room closed");

  const { data: existing } = await supabaseAdmin
    .from("tournament_players")
    .select(ROOM_PLAYER_COLS)
    .eq("room_id", room.id)
    .eq("client_id", client_id)
    .maybeSingle();
  if (existing) {
    const { data: renamed } = await supabaseAdmin
      .from("tournament_players")
      .update({ name })
      .eq("id", existing.id)
      .select(ROOM_PLAYER_COLS)
      .single();
    return { room, player: publicPlayer(renamed ?? existing, client_id) };
  }

  const { count } = await supabaseAdmin
    .from("tournament_players")
    .select("id", { count: "exact", head: true })
    .eq("room_id", room.id);
  if ((count ?? 0) >= 16) throw new Error("Room full");

  const { data: player, error } = await supabaseAdmin
    .from("tournament_players")
    .insert({ room_id: room.id, name, client_id })
    .select(ROOM_PLAYER_COLS)
    .single();
  if (error || !player) throw new Error("Could not join room");
  return { room, player: publicPlayer(player, client_id) };
}

export async function startRoomServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const roomId = uuid(i["roomId"], "room");
  const client_id = clientToken(i["clientId"]);

  const { data: host } = await supabaseAdmin
    .from("tournament_players")
    .select("client_id")
    .eq("room_id", roomId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!host || host.client_id !== client_id) throw new Error("Not room host");

  const { error } = await supabaseAdmin
    .from("tournament_rooms")
    .update({ status: "playing" })
    .eq("id", roomId);
  if (error) throw new Error("Could not start room");
  return { ok: true as const };
}

export async function submitRoomResultServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const roomId = uuid(i["roomId"], "room");
  const client_id = clientToken(i["clientId"]);

  const { data: room } = await supabaseAdmin
    .from("tournament_rooms")
    .select("status, questions, time_limit")
    .eq("id", roomId)
    .maybeSingle();
  if (!room || room.status !== "playing") throw new Error("Room not in play");

  // Keep the result inside what this room allows: no more correct answers than
  // questions, ten points per correct answer, and a time a person could do.
  const correct = Math.max(0, Math.min(room.questions, Math.round(Number(i["correct"]) || 0)));
  const points = correct * 10;
  const perQuestionMs = room.time_limit > 0 ? (room.time_limit + 5) * 1000 : 600_000;
  const ms_total = Math.max(
    room.questions * 300,
    Math.min(room.questions * perQuestionMs, Math.round(Number(i["msTotal"]) || 0)),
  );

  // A result is recorded once: a row that is already finished is left alone.
  const { data: updated, error } = await supabaseAdmin
    .from("tournament_players")
    .update({ points, correct, finished: true, ms_total })
    .eq("room_id", roomId)
    .eq("client_id", client_id)
    .eq("finished", false)
    .select("id");
  if (error) throw new Error("Could not submit result");
  if (!updated?.length) return { ok: true as const };

  const { count: pending } = await supabaseAdmin
    .from("tournament_players")
    .select("id", { count: "exact", head: true })
    .eq("room_id", roomId)
    .eq("finished", false);
  if ((pending ?? 0) === 0) {
    await supabaseAdmin.from("tournament_rooms").update({ status: "finished" }).eq("id", roomId);
  }
  return { ok: true as const };
}

export async function listClubsServer() {
  const { data, error } = await supabaseAdmin
    .from("clubs")
    .select("id, name, city, country")
    .order("name")
    .limit(1000);
  if (error) throw new Error("Could not list clubs");
  return data ?? [];
}

export async function listScoresServer(input: unknown) {
  const i = (input ?? {}) as Record<string, unknown>;
  const limit = Math.max(1, Math.min(500, Math.round(Number(i["limit"]) || 500)));
  const { data, error } = await supabaseAdmin
    .from("scores")
    .select("id, club_id, player_name, points, mode, created_at")
    .order("points", { ascending: false })
    .limit(limit);
  if (error) throw new Error("Could not list scores");
  return data ?? [];
}

/**
 * Trivia customisations as the public game needs them: visible questions in
 * full, hidden ones reduced to the key of the original question they switch off.
 */
export async function listPublicTriviaOverridesServer() {
  const { data, error } = await supabaseAdmin
    .from("trivia_questions")
    .select("base_key, categoria, nivel, pregunta, opciones, correcta, hidden, fen, solucion")
    .limit(2000);
  if (error) throw new Error("Could not list trivia questions");
  const out: Record<string, unknown>[] = [];
  for (const row of data ?? []) {
    if (!row.hidden) out.push(row);
    else if (row.base_key) out.push({ base_key: row.base_key, hidden: true });
  }
  return out;
}
