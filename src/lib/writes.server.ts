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
  const points = Math.max(0, Math.min(10000, Math.round(Number(i["points"]) || 0)));
  const mode = String(i["mode"] ?? "partida");
  if (!["partida", "torneo_bracket", "torneo_liga"].includes(mode)) {
    throw new Error("Invalid mode");
  }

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

  const { data } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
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
  return {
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
  "id, name, description, lang, club_id, author_name, source_type, background_key, background_url, created_at";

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
  return data;
}

export async function updatePackServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const id = uuid(i["id"], "pack");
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

export async function deletePackServer(input: unknown) {
  const i = input as Record<string, unknown>;
  const id = uuid(i["id"], "pack");
  await supabaseAdmin.from("pack_questions").delete().eq("pack_id", id);
  const { error } = await supabaseAdmin.from("packs").delete().eq("id", id);
  if (error) throw new Error("Could not delete pack");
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
