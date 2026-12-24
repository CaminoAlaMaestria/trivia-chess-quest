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
  nivel: string;
  club_id: string | null;
  author_name: string | null;
  source_type: string;
  background_key: string;
  background_url: string | null;
  created_at: string;
}

export interface PackQuestion {
  id?: string;
  intentos?: number;
  aciertos?: number;
  categoria: string;
  nivel: string;
  pregunta: string;
  opciones: string[];
  correcta: number;
  fen?: string | null;
  solucion?: string | null;
  en_trivial?: boolean;
}

export interface DraftQuestion extends PackQuestion {}

export const TRIVIA_CATEGORIES = [
  "historia",
  "actuales",
  "historicos",
  "reglas",
  "teoria",
  "problemas",
] as const;

export const TRIVIA_LEVELS = [
  "iniciacion",
  "basico1",
  "basico2",
  "medio",
  "avanzado",
  "experto",
] as const;

export async function listPacks(): Promise<Pack[]> {
  const { data, error } = await supabase
    .from("packs")
    .select(
      "id, name, description, lang, nivel, club_id, author_name, source_type, background_key, background_url, created_at",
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
      "id, name, description, lang, nivel, club_id, author_name, source_type, background_key, background_url, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as Pack | null) ?? null;
}

export async function listPackQuestions(packId: string): Promise<PackQuestion[]> {
  const { data, error } = await supabase
    .from("pack_questions")
    .select(
      "id, categoria, nivel, pregunta, opciones, correcta, fen, solucion, en_trivial, intentos, aciertos",
    )
    .eq("pack_id", packId)
    .order("orden");
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    intentos: row.intentos ?? 0,
    aciertos: row.aciertos ?? 0,
    categoria: row.categoria,
    nivel: row.nivel,
    pregunta: row.pregunta,
    opciones: (row.opciones as unknown as string[]) ?? [],
    correcta: row.correcta,
    fen: row.fen,
    solucion: row.solucion,
    en_trivial: row.en_trivial ?? false,
  }));
}


export async function uploadBackground(file: File): Promise<string> {
  const { uploadBackgroundFn } = await import("./writes.functions");
  const fileBase64 = await fileToBase64(file);
  const res = (await uploadBackgroundFn({
    data: { fileBase64, mime: file.type || "image/jpeg" },
  })) as { path: string };
  return res.path;
}

export async function backgroundUrl(pack: {
  background_key: string;
  background_url: string | null;
}): Promise<string | null> {
  if (pack.background_key === "custom" && pack.background_url) {
    const { signBackgroundFn } = await import("./writes.functions");
    const res = (await signBackgroundFn({ data: { path: pack.background_url } })) as {
      url: string | null;
    };
    return res.url;
  }
  const key = pack.background_key as Exclude<BackgroundKey, "custom">;
  return BACKGROUND_PRESETS[key] ?? null;
}

const PACK_KEYS = "trivial-pack-keys";

/** Edit keys of the packs created on this device (pack id -> key). */
function readPackKeys(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(PACK_KEYS) || "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

/** Ids of the packs this device created and may therefore edit or delete. */
export function ownedPackIds(): string[] {
  return Object.keys(readPackKeys());
}

export async function createPack(input: {
  name: string;
  description?: string;
  lang: string;
  nivel: string;
  clubId?: string | null;
  authorName?: string;
  sourceType: string;
  backgroundKey: BackgroundKey;
  backgroundPath?: string | null;
  questions: DraftQuestion[];
}): Promise<Pack> {
  const { createPackFn } = await import("./writes.functions");
  const { edit_key, ...pack } = (await createPackFn({ data: { ...input } })) as Pack & {
    edit_key: string | null;
  };
  if (edit_key) {
    const keys = readPackKeys();
    keys[pack.id] = edit_key;
    try {
      window.localStorage.setItem(PACK_KEYS, JSON.stringify(keys));
    } catch {}
  }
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

export async function updatePack(input: {
  id: string;
  name: string;
  description?: string;
  lang: string;
  nivel: string;
  clubId?: string | null;
  authorName?: string;
  sourceType: string;
  backgroundKey: BackgroundKey;
  backgroundPath?: string | null;
  questions: DraftQuestion[];
}): Promise<Pack> {
  const { updatePackFn } = await import("./writes.functions");
  return (await updatePackFn({
    data: { ...input, editKey: readPackKeys()[input.id] ?? null },
  })) as Pack;
}

export async function deletePack(id: string): Promise<void> {
  const { deletePackFn } = await import("./writes.functions");
  await deletePackFn({ data: { id, editKey: readPackKeys()[id] ?? null } });
}

export async function recordPackAnswer(questionId: string, correct: boolean): Promise<void> {
  const { recordPackAnswerFn } = await import("./writes.functions");
  await recordPackAnswerFn({ data: { questionId, correct } });
}
