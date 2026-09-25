export interface Question {
  categoria: string;
  nivel: string;
  pregunta: string;
  opciones: string[];
  correcta: number;
  fen?: string | null;
  solucion?: string | null;
}

interface Bank {
  preguntas: Question[];
}

let cache: Question[] | null = null;

export async function loadQuestions(): Promise<Question[]> {
  if (cache) return cache;
  const res = await fetch("/juego/data/preguntas.json");
  if (!res.ok) throw new Error("No se pudo cargar el banco de preguntas");
  const bank = (await res.json()) as Bank;
  cache = bank.preguntas.filter(
    (q) => Array.isArray(q.opciones) && q.opciones.length >= 2,
  );
  return cache;
}

export function shuffle<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = out[i]!;
    out[i] = out[j]!;
    out[j] = a;
  }
  return out;
}

export function pickQuestions(all: Question[], n: number): Question[] {
  return shuffle(all).slice(0, n).map((q) => shuffleOptions(q));
}

/** Deterministic PRNG so every device in an online room gets the same questions. */
export function seededShuffle<T>(arr: T[], seed: number): T[] {
  let s = seed >>> 0 || 1;
  const rand = () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const a = out[i]!;
    out[i] = out[j]!;
    out[j] = a;
  }
  return out;
}

export function pickQuestionsSeeded(all: Question[], n: number, seed: number): Question[] {
  return seededShuffle(all, seed)
    .slice(0, n)
    .map((q, i) => shuffleOptions(q, (seed + i * 7919) >>> 0));
}

/** Shuffle answer options of a question, remapping the correct index. */
export function shuffleOptions<T extends { opciones: string[]; correcta: number }>(
  q: T,
  seed?: number,
): T {
  const idx = q.opciones.map((_, i) => i);
  const order = seed === undefined ? shuffle(idx) : seededShuffle(idx, seed);
  return {
    ...q,
    opciones: order.map((i) => q.opciones[i]!),
    correcta: Math.max(0, order.indexOf(q.correcta)),
  };
}
