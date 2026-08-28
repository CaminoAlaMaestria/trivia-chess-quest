import { supabase } from "@/integrations/supabase/client";

export type BackgroundKey = "default" | "pupitre" | "torneo" | "biblioteca" | "custom";

export const BACKGROUND_PRESETS: Record<Exclude<BackgroundKey, "custom">, string | null> = {
  default: null,
  pupitre: "/juego/fondos/pupitre.jpg",
  torneo: "/juego/fondos/torneo.jpg",
  biblioteca: "/juego/fondos/biblioteca.jpg",
};

export const BUCKET = "pack-backgrounds";

export interface Pack {
  id: string;
  name: string;
  description: string | null;
  lang: string;
  club_id: string | null;
  author_name: string | null;
  source_type: string;
  background_key: string;
  background_url: string | null;
  created_at: string;
}

export interface PackQuestion {
  categoria: string;
  nivel: string;
  pregunta: string;
  opciones: string[];
  correcta: number;
}

export interface DraftQuestion extends PackQuestion {}

export async function listPacks(): Promise<Pack[]> {
  const { data, error } = await supabase
    .from("packs")
    .select(
      "id, name, description, lang, club_id, author_name, source_type, background_key, background_url, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as Pack[];
}

export async function getPack(id: string): Promise<Pack | null> {
  const { data, error } = await supabase
    .from("packs")
    .select(
      "id, name, description, lang, club_id, author_name, source_type, background_key, background_url, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as Pack | null) ?? null;
}

export async function listPackQuestions(packId: string): Promise<PackQuestion[]> {
  const { data, error } = await supabase
    .from("pack_questions")
    .select("categoria, nivel, pregunta, opciones, correcta")
    .eq("pack_id", packId)
    .order("orden");
  if (error) throw error;
  return (data ?? []).map((row) => ({
    categoria: row.categoria,
    nivel: row.nivel,
    pregunta: row.pregunta,
    opciones: (row.opciones as unknown as string[]) ?? [],
    correcta: row.correcta,
  }));
}

export async function uploadBackground(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "image/jpeg",
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function backgroundUrl(pack: {
  background_key: string;
  background_url: string | null;
}): Promise<string | null> {
  if (pack.background_key === "custom" && pack.background_url) {
    const { data } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(pack.background_url, 60 * 60 * 24 * 7);
    return data?.signedUrl ?? null;
  }
  const key = pack.background_key as Exclude<BackgroundKey, "custom">;
  return BACKGROUND_PRESETS[key] ?? null;
}

export async function createPack(input: {
  name: string;
  description?: string;
  lang: string;
  clubId?: string | null;
  authorName?: string;
  sourceType: string;
  backgroundKey: BackgroundKey;
  backgroundPath?: string | null;
  questions: DraftQuestion[];
}): Promise<Pack> {
  const { data, error } = await supabase
    .from("packs")
    .insert({
      name: input.name.trim(),
      description: input.description?.trim() || null,
      lang: input.lang,
      club_id: input.clubId || null,
      author_name: input.authorName?.trim() || null,
      source_type: input.sourceType,
      background_key: input.backgroundKey,
      background_url: input.backgroundPath || null,
    })
    .select(
      "id, name, description, lang, club_id, author_name, source_type, background_key, background_url, created_at",
    )
    .single();
  if (error) throw error;
  const pack = data as Pack;

  const rows = input.questions.map((q, i) => ({
    pack_id: pack.id,
    categoria: q.categoria || "Temático",
    nivel: q.nivel === "avanzado" ? "avanzado" : "iniciacion",
    pregunta: q.pregunta.trim(),
    opciones: q.opciones,
    correcta: q.correcta,
    orden: i,
  }));
  const { error: qError } = await supabase.from("pack_questions").insert(rows);
  if (qError) throw qError;
  return pack;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function detectKind(file: File): string {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pgn")) return "pgn";
  if (name.endsWith(".epub")) return "ebook";
  if (name.endsWith(".html") || name.endsWith(".htm")) return "html";
  if (name.endsWith(".txt") || name.endsWith(".md")) return "texto";
  if (file.type.startsWith("image/")) return "imagen";
  if (file.type.startsWith("video/")) return "video";
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  return "texto";
}
