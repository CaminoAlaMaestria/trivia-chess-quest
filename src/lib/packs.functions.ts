import { createServerFn } from "@tanstack/react-start";

export const extractPackQuestions = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const i = input as Record<string, unknown>;
    const kind = String(i["kind"] ?? "texto");
    const allowed = [
      "pgn",
      "texto",
      "pdf",
      "imagen",
      "video",
      "ebook",
      "web",
      "html",
      "manual",
    ];
    if (!allowed.includes(kind)) throw new Error("Tipo de fuente no válido");
    const count = Math.max(3, Math.min(48, Number(i["count"] ?? 24)));
    return {
      kind: kind as
        | "pgn"
        | "texto"
        | "pdf"
        | "imagen"
        | "video"
        | "ebook"
        | "web"
        | "html"
        | "manual",
      lang: i["lang"] === "en" ? ("en" as const) : ("es" as const),
      count,
      topic: i["topic"] ? String(i["topic"]).slice(0, 120) : undefined,
      category: i["category"] ? String(i["category"]).slice(0, 40) : undefined,
      text: i["text"] ? String(i["text"]) : undefined,
      url: i["url"] ? String(i["url"]) : undefined,
      fileBase64: i["fileBase64"] ? String(i["fileBase64"]) : undefined,
      mime: i["mime"] ? String(i["mime"]) : undefined,
      filename: i["filename"] ? String(i["filename"]) : undefined,
      allowGeneral: i["allowGeneral"] === true,
      avoid: Array.isArray(i["avoid"])
        ? (i["avoid"] as unknown[]).map((s) => String(s).slice(0, 400)).slice(0, 200)
        : undefined,
    };
  })
  .handler(async ({ data }) => {
    const { generateDraftQuestions } = await import("./packs-extract.server");
    const questions = await generateDraftQuestions(data);
    return { questions };
  });
