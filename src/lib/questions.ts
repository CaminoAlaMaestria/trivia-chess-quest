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
  return shuffle(all).slice(0, n);
}
