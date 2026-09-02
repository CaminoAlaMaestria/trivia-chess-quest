import { supabase } from "@/integrations/supabase/client";

export const TRIVIA_LEVELS = [
  "iniciacion",
  "basico1",
  "basico2",
  "medio",
  "avanzado",
  "experto",
] as const;

export const TRIVIA_CATEGORIES = [
  "historia",
  "historicos",
  "actuales",
  "reglas",
  "teoria",
  "problemas",
] as const;

export type TriviaLevel = (typeof TRIVIA_LEVELS)[number];

export interface TriviaQuestion {
  id?: string | null;
  /** identifies the original JSON question this row overrides (null for new ones) */
  baseKey: string | null;
  categoria: string;
  nivel: string;
  pregunta: string;
  opciones: string[];
  correcta: number;
  hidden: boolean;
  /** optional interactive board */
  fen?: string | null;
  solucion?: string | null;
  /** true when the row only exists in the static file (not customised yet) */
  isBase: boolean;
}

export function baseKeyOf(pregunta: string): string {
  return pregunta
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 180);
}

interface BaseRow {
  categoria: string;
  nivel: string;
  pregunta: string;
  opciones: string[];
  correcta: number;
}

export async function listBaseQuestions(): Promise<BaseRow[]> {
  const res = await fetch("/juego/data/preguntas.json", { cache: "no-store" });
  const json = (await res.json()) as { preguntas?: BaseRow[] };
  return json.preguntas ?? [];
}

export async function listOverrides() {
  const { data, error } = await supabase
    .from("trivia_questions")
    .select("id, base_key, categoria, nivel, pregunta, opciones, correcta, hidden, fen, solucion")
    .limit(2000);
  if (error) throw error;
  return data ?? [];
}

/** Merge the static file with the stored customisations. */
export async function listTriviaQuestions(): Promise<TriviaQuestion[]> {
  const [base, overrides] = await Promise.all([
    listBaseQuestions().catch(() => [] as BaseRow[]),
    listOverrides().catch(() => []),
  ]);
  const byKey = new Map(
    overrides.filter((o) => o.base_key).map((o) => [o.base_key as string, o]),
  );

  const merged: TriviaQuestion[] = base.map((b) => {
    const key = baseKeyOf(b.pregunta);
    const o = byKey.get(key);
    if (o) {
      return {
        id: o.id,
        baseKey: key,
        categoria: o.categoria,
        nivel: o.nivel,
        pregunta: o.pregunta,
        opciones: (o.opciones as unknown as string[]) ?? [],
        correcta: o.correcta,
        hidden: o.hidden,
        fen: o.fen ?? null,
        solucion: o.solucion ?? null,
        isBase: false,
      };
    }
    return {
      id: null,
      baseKey: key,
      categoria: b.categoria,
      nivel: b.nivel,
      pregunta: b.pregunta,
      opciones: b.opciones,
      correcta: b.correcta,
      hidden: false,
      fen: null,
      solucion: null,
      isBase: true,
    };
  });

  for (const o of overrides) {
    if (o.base_key) continue;
    merged.push({
      id: o.id,
      baseKey: null,
      categoria: o.categoria,
      nivel: o.nivel,
      pregunta: o.pregunta,
      opciones: (o.opciones as unknown as string[]) ?? [],
      correcta: o.correcta,
      hidden: o.hidden,
      fen: o.fen ?? null,
      solucion: o.solucion ?? null,
      isBase: false,
    });
  }
  return merged;
}

export async function saveTriviaQuestion(q: TriviaQuestion): Promise<{ id: string }> {
  const { saveTriviaQuestionFn } = await import("./writes.functions");
  return (await saveTriviaQuestionFn({
    data: {
      id: q.id ?? null,
      baseKey: q.baseKey,
      categoria: q.categoria,
      nivel: q.nivel,
      pregunta: q.pregunta,
      opciones: q.opciones,
      correcta: q.correcta,
      hidden: q.hidden,
      fen: q.fen ?? null,
      solucion: q.solucion ?? null,
    },
  })) as { id: string };
}

export async function deleteTriviaQuestion(id: string): Promise<void> {
  const { deleteTriviaQuestionFn } = await import("./writes.functions");
  await deleteTriviaQuestionFn({ data: { id } });
}
