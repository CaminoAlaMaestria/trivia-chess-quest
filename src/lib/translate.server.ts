/** AI-backed translation with a database cache (server only). */

export function textHash(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 + c, 2654435761) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

const LANG_NAME: Record<string, string> = {
  en: "English",
  es: "Spanish",
};

async function aiTranslate(texts: string[], lang: string): Promise<string[]> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI no configurada");
  const target = LANG_NAME[lang] ?? "English";

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "google/gemini-3.7-flash",
      messages: [
        {
          role: "system",
          content:
            `You translate chess trivia questions and answer options into ${target}. ` +
            `Return strict JSON: {"items":[{"i":<index>,"t":"<translation>"}]}. ` +
            `Translate every item, keep player names, numbers and FEN strings unchanged, ` +
            `keep the same meaning and a similar length. Never answer the questions. ` +
            `IMPORTANT chess notation (SAN): Spanish piece letters differ from English. ` +
            `When translating to English convert piece letters in moves: A(Alfil)→B, C(Caballo)→N, T(Torre)→R, R(Rey)→K, D(Dama)→Q. ` +
            `When translating to Spanish convert the other way: B→A, N→C, R→T, K→R, Q→D. ` +
            `Examples: Ae2=Be2, Ce3=Ne3, Te4=Re4, Re1=Ke1, De7=Qe7, Cxf3=Nxf3, Dxd8=Qxd8. ` +
            `Pawns have no letter. Do NOT alter letters inside FEN strings.`,
        },
        {
          role: "user",
          content: JSON.stringify({
            items: texts.map((t, i) => ({ i, t })),
          }),
        },
      ],
      response_format: { type: "json_object" },
    }),
  });
  if (res.status === 429) throw new Error("RATE_LIMIT");
  if (res.status === 402) throw new Error("NO_CREDITS");
  if (!res.ok) throw new Error(`AI_ERROR_${res.status}`);

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = (json.choices?.[0]?.message?.content ?? "{}")
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  let parsed: { items?: Array<{ i?: number; t?: string }> };
  try {
    parsed = JSON.parse(raw) as { items?: Array<{ i?: number; t?: string }> };
  } catch {
    return texts;
  }
  const out = texts.slice();
  for (const item of parsed.items ?? []) {
    const idx = Number(item?.i);
    const val = String(item?.t ?? "").trim();
    if (Number.isInteger(idx) && idx >= 0 && idx < out.length && val) out[idx] = val;
  }
  return out;
}

/**
 * Texts the app is willing to pay to translate: questions and answers of the
 * built-in bank, of saved packs and of the Trivial editor. Anything else is
 * returned untranslated, so the endpoint cannot be used as a free translator.
 */
async function knownTexts(candidates: string[]): Promise<Set<string>> {
  const known = new Set<string>();
  if (!candidates.length) return known;

  const bank = (await import("../../public/juego/data/preguntas.json")).default as {
    preguntas?: Array<{ pregunta?: string; opciones?: string[] }>;
  };
  const builtIn = new Set<string>();
  for (const q of bank.preguntas ?? []) {
    builtIn.add(String(q.pregunta ?? "").trim());
    for (const o of q.opciones ?? []) builtIn.add(String(o ?? "").trim());
  }
  const rest: string[] = [];
  for (const t of candidates) {
    if (builtIn.has(t)) known.add(t);
    else rest.push(t);
  }

  if (rest.length) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.rpc("known_question_texts", { _texts: rest });
    for (const t of (data ?? []) as string[]) known.add(t);
  }
  return known;
}

const MAX_TEXTS = 400;
const BATCH = 40;

export async function translateTextsServer(
  textsRaw: unknown,
  langRaw: unknown,
): Promise<{ items: Record<string, string> }> {
  const lang = langRaw === "en" || langRaw === "es" ? langRaw : "en";
  const texts = (Array.isArray(textsRaw) ? textsRaw : [])
    .map((t) => String(t ?? "").trim())
    .filter((t) => t.length > 0 && t.length < 800)
    .slice(0, MAX_TEXTS);
  if (!texts.length) return { items: {} };

  const unique = Array.from(new Set(texts));
  const result: Record<string, string> = {};

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const hashes = unique.map((t) => textHash(t));
  const { data: cached } = await supabaseAdmin
    .from("translations")
    .select("hash, source, texto")
    .eq("lang", lang)
    .in("hash", hashes);

  const bySource = new Map((cached ?? []).map((r) => [r.source, r.texto]));
  for (const [src, tr] of bySource) result[src] = tr;
  const uncached = unique.filter((t) => !bySource.has(t));
  const allowed = await knownTexts(uncached);
  const missing = uncached.filter((t) => allowed.has(t));

  for (let i = 0; i < missing.length; i += BATCH) {
    const chunk = missing.slice(i, i + BATCH);
    let translated: string[];
    try {
      translated = await aiTranslate(chunk, lang);
    } catch {
      translated = chunk;
      chunk.forEach((src, k) => (result[src] = translated[k] ?? src));
      continue;
    }
    const rows = chunk.map((src, k) => ({
      hash: textHash(src),
      lang,
      source: src,
      texto: translated[k] ?? src,
    }));
    rows.forEach((r) => (result[r.source] = r.texto));
    await supabaseAdmin.from("translations").upsert(rows, { onConflict: "hash,lang" });
  }

  return { items: result };
}
