import type { Question } from "./questions";

const CACHE_KEY = "trivialAjedrez.tr.v2";

type Cache = Record<string, Record<string, string>>;

function readCache(): Cache {
  if (typeof localStorage === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") as Cache;
  } catch {
    return {};
  }
}

function writeCache(cache: Cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {}
}

/** Translate a list of strings; falls back to the originals on any failure. */
export async function translateTexts(
  texts: string[],
  lang: string,
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(texts.map((t) => (t ?? "").trim()).filter(Boolean)));
  if (!unique.length || lang === "es") return {};

  const cache = readCache();
  const langCache = cache[lang] ?? {};
  const out: Record<string, string> = {};
  const missing: string[] = [];
  for (const text of unique) {
    const hit = langCache[text];
    if (hit) out[text] = hit;
    else missing.push(text);
  }
  if (!missing.length) return out;

  for (let i = 0; i < missing.length; i += 120) {
    const chunk = missing.slice(i, i + 120);
    try {
      const res = await fetch("/api/public/translate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texts: chunk, lang }),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { items?: Record<string, string> };
      Object.assign(out, json.items ?? {});
      Object.assign(langCache, json.items ?? {});
    } catch {}
  }
  cache[lang] = langCache;
  writeCache(cache);
  return out;
}

/** Translate the visible text of a set of questions into the given language. */
export async function translateQuestions<T extends Question>(
  questions: T[],
  lang: string,
): Promise<T[]> {
  if (lang === "es" || !questions.length) return questions;
  const texts: string[] = [];
  for (const q of questions) {
    texts.push(q.pregunta);
    for (const o of q.opciones ?? []) texts.push(o);
  }
  const map = await translateTexts(texts, lang);
  if (!Object.keys(map).length) return questions;
  return questions.map((q) => ({
    ...q,
    pregunta: map[q.pregunta.trim()] ?? q.pregunta,
    opciones: (q.opciones ?? []).map((o) => map[(o ?? "").trim()] ?? o),
  }));
}
