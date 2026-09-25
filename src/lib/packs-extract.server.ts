import { unzipSync, strFromU8 } from "fflate";

export type SourceKind =
  | "pgn"
  | "texto"
  | "pdf"
  | "imagen"
  | "video"
  | "ebook"
  | "web"
  | "html"
  | "manual";

export interface ExtractInput {
  kind: SourceKind;
  lang: "es" | "en";
  count: number;
  topic?: string | undefined;
  category?: string | undefined;
  text?: string | undefined;
  url?: string | undefined;
  fileBase64?: string | undefined;
  mime?: string | undefined;
  filename?: string | undefined;
  avoid?: string[] | undefined;
  allowGeneral?: boolean | undefined;
}

export interface DraftQuestion {
  pregunta: string;
  opciones: string[];
  correcta: number;
  categoria: string;
  nivel: string;
  fen?: string | null;
  solucion?: string | null;
}

const MAX_TEXT = 24000;

export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function epubToText(base64: string): string {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const files = unzipSync(bytes);
  const parts: string[] = [];
  for (const name of Object.keys(files).sort()) {
    if (!/\.x?html?$/i.test(name)) continue;
    const raw = files[name];
    if (!raw) continue;
    parts.push(stripHtml(strFromU8(raw)));
    if (parts.join(" ").length > MAX_TEXT) break;
  }
  return parts.join("\n").slice(0, MAX_TEXT);
}

export async function fetchUrlText(url: string): Promise<string> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("URL no válida");
  }
  const res = await fetch(parsed.toString(), {
    headers: { "user-agent": "Mozilla/5.0 (compatible; ChessTriviaBot/1.0)" },
  });
  if (!res.ok) throw new Error(`No se pudo leer el enlace (${res.status})`);
  const body = await res.text();
  return stripHtml(body).slice(0, MAX_TEXT);
}

function normText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export const CATEGORY_KEYS = [
  "historia",
  "historicos",
  "actuales",
  "reglas",
  "teoria",
  "problemas",
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  historia: "History of chess",
  historicos: "Historic players",
  actuales: "Current players",
  reglas: "Chess rules",
  teoria: "Chess theory",
  problemas: "Chess problems / tactics",
};

function normalizeCategory(value: string): string {
  const v = normText(value);
  for (const key of CATEGORY_KEYS) {
    if (v === key) return key;
  }
  if (/histor/.test(v) && /(jugador|player)/.test(v)) return "historicos";
  if (/histor/.test(v)) return "historia";
  if (/(actual|current|moderno|modern)/.test(v)) return "actuales";
  if (/(regla|rule)/.test(v)) return "reglas";
  if (/(teor|theor|apertur|opening|final|endgame)/.test(v)) return "teoria";
  if (/(problem|tact|puzzle|mate)/.test(v)) return "problemas";
  return "";
}

function systemPrompt(
  lang: string,
  count: number,
  avoid: string[],
  category?: string,
  allowGeneral = false,
): string {
  const language = lang === "en" ? "English" : "Spanish";
  const perCategory = Math.floor(count / CATEGORY_KEYS.length);
  const only =
    category && (CATEGORY_KEYS as readonly string[]).includes(category) ? category : null;
  return [
    `You are a chess educator building a trivia question pack in ${language}.`,
    `Create exactly ${count} multiple-choice questions strictly grounded in the provided source material.`,
    ...(only
      ? [
          `ALL ${count} questions MUST belong to the single category "${only}" (${CATEGORY_LABELS[only]}); set "categoria" to "${only}" in every question and never use any other category.`,
          only === "problemas"
            ? `Every question must be a tactical/board problem drawn from the positions, diagrams or games in the source: include "fen" and, when asking for the best move, "solucion".`
            : allowGeneral
              ? `Focus strictly on that topic; if the source is thin, complete with well-established chess knowledge about the same topic.`
              : `Focus strictly on that topic using ONLY the source. If the source has no material for it, return fewer questions or an empty list; NEVER invent or use outside knowledge.`,
        ]
      : [
          `Balance them across these six categories, using the exact key in "categoria": ${CATEGORY_KEYS.map(
            (k) => `"${k}" (${CATEGORY_LABELS[k]})`,
          ).join(", ")}.`,
          allowGeneral && perCategory > 0
            ? `Whenever the source allows it, produce exactly ${perCategory} questions per category; if the source lacks material for one category, use general chess knowledge related to the source theme to complete that category instead of leaving it empty.`
            : `Aim for up to ${Math.max(1, perCategory)} questions per category, but ONLY for categories actually covered by the source. If the source has no material for a category, leave that category with zero questions; NEVER invent questions or use outside knowledge. Returning fewer than ${count} questions is correct in that case.`,
        ]),
    ...(avoid.length
      ? [
          `The pack already contains the following questions; create NEW questions that do NOT repeat them or ask the same facts in different words: ${avoid
            .slice(0, 120)
            .map((q) => `"${q}"`)
            .join(" | ")}`,
        ]
      : []),
    `Each question must have 4 plausible options and exactly one correct answer.`,
    allowGeneral
      ? `Prefer facts supported by the source; only fall back to well-established chess knowledge when a category cannot be covered by the source.`
      : `Every question must be directly supported by the source material.`,
    `When the source contains chess diagrams, positions or annotated games, build board questions: include "fen" with the FEN of the position (board placement plus side to move) and, when the question asks for the best move, "solucion" with that move in coordinate form (from-square + to-square, e.g. "e2e4"). Make sure the move matches the FEN. Omit "fen" and "solucion" for purely textual questions.`,
    `Return ONLY JSON: {"questions":[{"pregunta":string,"opciones":[string,string,string,string],"correcta":number,"categoria":string,"nivel":"iniciacion"|"avanzado","fen":string|null,"solucion":string|null}]}`,
    `"correcta" is the 0-based index of the correct option. "categoria" MUST be one of the six keys above.`,
  ].join(" ");
}



export async function buildUserContent(
  input: ExtractInput,
): Promise<Array<Record<string, unknown>>> {
  const blocks: Array<Record<string, unknown>> = [];
  const intro =
    (input.topic ? `Theme: ${input.topic}. ` : "") +
    `Source type: ${input.kind}. Build the question pack from this material:`;
  blocks.push({ type: "text", text: intro });

  const mime = input.mime ?? "application/octet-stream";
  switch (input.kind) {
    case "web":
      blocks.push({ type: "text", text: await fetchUrlText(input.url ?? "") });
      break;
    case "ebook":
      blocks.push({ type: "text", text: epubToText(input.fileBase64 ?? "") });
      break;
    case "html":
      blocks.push({
        type: "text",
        text: input.url
          ? await fetchUrlText(input.url)
          : stripHtml(input.text ?? "").slice(0, MAX_TEXT),
      });
      break;
    case "pdf":
      blocks.push({
        type: "file",
        file: {
          filename: input.filename ?? "documento.pdf",
          file_data: `data:${mime};base64,${input.fileBase64 ?? ""}`,
        },
      });
      break;
    case "imagen":
      blocks.push({
        type: "image_url",
        image_url: { url: `data:${mime};base64,${input.fileBase64 ?? ""}` },
      });
      break;
    case "video":
      blocks.push({
        type: "video_url",
        video_url: { url: `data:${mime};base64,${input.fileBase64 ?? ""}` },
      });
      break;
    default:
      blocks.push({ type: "text", text: (input.text ?? "").slice(0, MAX_TEXT) });
  }
  return blocks;
}

export async function generateDraftQuestions(
  input: ExtractInput,
): Promise<DraftQuestion[]> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI no configurada");

  const content = await buildUserContent(input);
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
          content: systemPrompt(input.lang, input.count, input.avoid ?? [], input.category, input.allowGeneral === true),
        },
        { role: "user", content },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (res.status === 429) throw new Error("RATE_LIMIT");
  if (res.status === 402) throw new Error("NO_CREDITS");
  if (!res.ok) throw new Error(`AI_ERROR_${res.status}: ${await res.text()}`);

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = json.choices?.[0]?.message?.content ?? "{}";
  const cleaned = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  let parsed: { questions?: unknown };
  try {
    parsed = JSON.parse(cleaned) as { questions?: unknown };
  } catch {
    throw new Error("La IA no devolvió preguntas válidas");
  }
  const list = Array.isArray(parsed.questions) ? parsed.questions : [];
  const avoidSet = new Set((input.avoid ?? []).map((q) => normText(q)));
  const seen = new Set<string>();
  return list
    .map((raw): DraftQuestion | null => {
      const q = raw as Partial<DraftQuestion>;
      const opciones = (Array.isArray(q.opciones) ? q.opciones : [])
        .map((o) => String(o).trim())
        .filter(Boolean)
        .slice(0, 6);
      const pregunta = String(q.pregunta ?? "").trim();
      if (pregunta.length < 5 || opciones.length < 2) return null;
      const correcta = Number(q.correcta ?? 0);
      const fenRaw = String(q.fen ?? "").trim();
      const fen = /^([1-8prnbqkPRNBQK]+\/){7}[1-8prnbqkPRNBQK]+(\s|$)/.test(fenRaw)
        ? fenRaw.slice(0, 120)
        : null;
      const solRaw = String(q.solucion ?? "").trim().toLowerCase().replace(/[^a-h1-8]/g, "");
      const solucion = fen && /^[a-h][1-8][a-h][1-8]$/.test(solRaw) ? solRaw : null;
      return {
        fen,
        solucion,
        pregunta: pregunta.slice(0, 400),
        opciones,
        correcta: correcta >= 0 && correcta < opciones.length ? correcta : 0,
        categoria:
          input.category && (CATEGORY_KEYS as readonly string[]).includes(input.category)
            ? input.category
            : normalizeCategory(String(q.categoria ?? "")),
        nivel: q.nivel === "avanzado" ? "avanzado" : "iniciacion",
      };
    })
    .filter((q): q is DraftQuestion => {
      if (!q || !q.categoria) return false;
      const key = normText(q.pregunta);
      if (!key || avoidSet.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 60);
}
