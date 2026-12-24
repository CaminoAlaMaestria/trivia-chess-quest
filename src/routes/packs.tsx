import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";

import { ChessDiagram, isValidFen } from "../components/ChessDiagram";
import { BoardEditor } from "../components/BoardEditor";
import { useI18n } from "../lib/i18n";
import { useCreator } from "../lib/auth";
import { listClubs, type Club } from "../lib/clubs";
import { extractPackQuestions } from "../lib/packs.functions";
import {
  BACKGROUND_PRESETS,
  backgroundUrl,
  TRIVIA_CATEGORIES,
  TRIVIA_LEVELS,
  createPack,
  deletePack,
  detectKind,
  fileToBase64,
  listPackQuestions,
  listPacks,
  ownedPackIds,
  updatePack,
  type BackgroundKey,
  type DraftQuestion,
  type Pack,
} from "../lib/packs";

export const Route = createFileRoute("/packs")({
  head: () => ({
    meta: [
      { title: "Packs temáticos — Camino a la Maestría" },
      {
        name: "description",
        content:
          "Crea packs de preguntas de ajedrez desde PGN, PDF, imágenes, vídeo, EPUB o enlaces web, revísalas y juega partidas temáticas con tu club.",
      },
      { property: "og:title", content: "Packs temáticos — Camino a la Maestría" },
      {
        property: "og:description",
        content:
          "Sube tus archivos de ajedrez y genera preguntas con IA para partidas temáticas de tu club o escuela.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PacksPage,
});

type SourceMode = "file" | "url" | "text";

const BG_KEYS: BackgroundKey[] = ["default", "pupitre", "torneo", "biblioteca", "custom"];

function PacksPage() {
  const { isCreator } = useCreator();
  const { t, locale } = useI18n();
  const extract = useServerFn(extractPackQuestions);

  const [packs, setPacks] = useState<Pack[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [author, setAuthor] = useState("");
  const [clubId, setClubId] = useState("");
  const [packNivel, setPackNivel] = useState("");
  const [topic, setTopic] = useState("");
  const [genCategory, setGenCategory] = useState("");
  const [boardEditor, setBoardEditor] = useState<number | null>(null);
  const [count, setCount] = useState(24);
  const [mode, setMode] = useState<SourceMode>("file");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [bgKey, setBgKey] = useState<BackgroundKey>("default");
  const [bgFile, setBgFile] = useState<File | null>(null);
  const [bgPreview, setBgPreview] = useState<string | null>(null);
  const [bgPath, setBgPath] = useState<string | null>(null);
  const [savedBgs, setSavedBgs] = useState<{ path: string; url: string; name: string }[]>([]);

  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [busy, setBusy] = useState<"idle" | "ai" | "save">("idle");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [askMissing, setAskMissing] = useState<{
    labels: string;
    resolve: (ok: boolean) => void;
  } | null>(null);
  const [saved, setSaved] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Packs created on this device; only these (or any, for the creator) can be
  // edited or deleted. The server enforces the same rule.
  const [owned, setOwned] = useState<string[]>([]);
  useEffect(() => {
    setOwned(ownedPackIds());
  }, [packs]);

  useEffect(() => {
    listPacks().then(setPacks).catch(() => setPacks([]));
    listClubs().then(setClubs).catch(() => setClubs([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const customs = packs.filter((p) => p.background_key === "custom" && p.background_url);
    const seen = new Set<string>();
    const unique = customs.filter((p) => {
      const path = p.background_url as string;
      if (seen.has(path)) return false;
      seen.add(path);
      return true;
    });
    Promise.all(
      unique.map(async (p) => {
        const url = await backgroundUrl(p).catch(() => null);
        return url ? { path: p.background_url as string, url, name: p.name } : null;
      }),
    ).then((items) => {
      if (!cancelled) setSavedBgs(items.filter(Boolean) as { path: string; url: string; name: string }[]);
    });
    return () => {
      cancelled = true;
    };
  }, [packs]);

  useEffect(() => {
    if (!bgFile) return;
    const objectUrl = URL.createObjectURL(bgFile);
    setBgPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [bgFile]);

  async function buildSourcePayload(): Promise<Record<string, unknown> | null> {
    if (mode === "file" && file) {
      const payload: Record<string, unknown> = {
        kind: detectKind(file),
        mime: file.type || "application/octet-stream",
        filename: file.name,
        fileBase64: await fileToBase64(file),
      };
      if (payload["kind"] === "texto" || payload["kind"] === "pgn" || payload["kind"] === "html") {
        payload["text"] = await file.text();
        delete payload["fileBase64"];
      }
      return payload;
    }
    if (mode === "url" && url.trim()) return { kind: "web", url: url.trim() };
    if (mode === "text" && text.trim()) return { kind: "texto", text };
    return null;
  }

  async function fillMissingCategories(
    base: Record<string, unknown>,
    current: DraftQuestion[],
  ): Promise<DraftQuestion[]> {
    const cats = genCategory
      ? [genCategory]
      : ["historia", "historicos", "actuales", "reglas", "teoria", "problemas"];
    const missing = cats.filter((c) => !current.some((q) => q.categoria === c));
    if (!missing.length) return [];
    const labels = missing.map((c) => t(`cat.${c}`) || c).join(", ");
    const ok = await new Promise<boolean>((resolve) => setAskMissing({ labels, resolve }));
    if (!ok) return [];
    const extra: DraftQuestion[] = [];
    for (const cat of missing) {
      const res = await extract({
        data: {
          ...base,
          category: cat,
          count: 4,
          allowGeneral: true,
          avoid: [...current, ...extra].map((q) => q.pregunta),
        },
      });
      extra.push(...(res.questions as DraftQuestion[]));
    }
    return extra;
  }

  async function handleGenerate() {
    setError("");
    setNotice("");
    setSaved(false);
    const source = await buildSourcePayload();
    if (!source) return setError(t("pack.needSource"));
    const payload: Record<string, unknown> = {
      lang: locale,
      count,
      topic: topic.trim() || undefined,
      category: genCategory || undefined,
      ...source,
    };

    setBusy("ai");
    try {
      const res = await extract({ data: payload });
      const first = res.questions as DraftQuestion[];
      const extra = await fillMissingCategories(payload, first);
      const all = [...first, ...extra];
      setQuestions(all);
      if (!all.length) setError(t("pack.aiError"));
    } catch (e) {
      const msg = String((e as Error)?.message ?? "");
      setError(
        msg.includes("RATE_LIMIT")
          ? t("pack.rateLimit")
          : msg.includes("NO_CREDITS")
            ? t("pack.noCredits")
            : t("pack.aiError"),
      );
    } finally {
      setBusy("idle");
    }
  }


  function normKey(s: string): string {
    return s.toLowerCase().replace(/\s+/g, " ").trim();
  }

  async function handleGenerateMore() {
    setError("");
    setNotice("");
    setSaved(false);
    const avoid = questions.map((q) => q.pregunta);
    setBusy("ai");
    try {
      const source = await buildSourcePayload();
      const moreBase: Record<string, unknown> = {
        lang: locale,
        count: 24,
        topic: topic.trim() || name.trim() || undefined,
        category: genCategory || undefined,
        avoid,
        ...(source ?? {
          kind: "texto",
          text: `${name}. ${description}`.trim() || name,
        }),
      };
      const res = await extract({ data: moreBase });
      const got = res.questions as DraftQuestion[];
      const extra = await fillMissingCategories(moreBase, [...questions, ...got]);

      const existing = new Set(avoid.map(normKey));
      const fresh = [...got, ...extra].filter(
        (q) => !existing.has(normKey(q.pregunta)),
      );
      if (fresh.length) {
        setQuestions((prev) => [...prev, ...fresh]);
        setNotice(t("pack.addedMore", { n: String(fresh.length) }));
      } else {
        setNotice(t("pack.noNewQuestions"));
      }
    } catch (e) {
      const msg = String((e as Error)?.message ?? "");
      setError(
        msg.includes("RATE_LIMIT")
          ? t("pack.rateLimit")
          : msg.includes("NO_CREDITS")
            ? t("pack.noCredits")
            : t("pack.aiError"),
      );
    } finally {
      setBusy("idle");
    }
  }

  function updateQuestion(index: number, patch: Partial<DraftQuestion>) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  function updateOption(index: number, optIndex: number, value: string) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === index
          ? { ...q, opciones: q.opciones.map((o, j) => (j === optIndex ? value : o)) }
          : q,
      ),
    );
  }

  async function handleSave() {
    setError("");
    if (!name.trim()) return setError(t("pack.needName"));
    if (!packNivel) return setError(t("pack.needLevel"));
    const clean = questions.filter(
      (q) => q.pregunta.trim().length >= 5 && q.opciones.filter((o) => o.trim()).length >= 2,
    );
    if (clean.length === 0) return setError(t("pack.needQuestions"));

    setBusy("save");
    try {
      let backgroundPath: string | null = null;
      let key = bgKey;
      if (bgKey === "custom") {
        if (bgFile) {
          const { uploadBackground } = await import("../lib/packs");
          backgroundPath = await uploadBackground(bgFile);
        } else if (bgPath) {
          backgroundPath = bgPath;
        } else {
          key = "default";
        }
      }
      const payload = {
        name,
        description,
        lang: locale,
        nivel: packNivel,
        clubId: clubId || null,
        authorName: author,
        sourceType: mode === "url" ? "web" : file ? detectKind(file) : "texto",
        backgroundKey: key,
        backgroundPath,
        questions: clean.map((q) => ({
          ...q,
          opciones: q.opciones.filter((o) => o.trim()),
        })),
      };
      if (editingId) {
        const pack = await updatePack({ ...payload, id: editingId });
        setPacks((prev) => prev.map((p) => (p.id === pack.id ? pack : p)));
      } else {
        const pack = await createPack(payload);
        setPacks((prev) => [pack, ...prev]);
      }
      resetForm();
      setSaved(true);
    } catch {
      setError(t("pack.saveError"));
    } finally {
      setBusy("idle");
    }
  }

  function resetForm() {
    setEditingId(null);
    setQuestions([]);
    setName("");
    setDescription("");
    setAuthor("");
    setClubId("");
    setPackNivel("");
    setBgKey("default");
    setBgFile(null);
    setBgPath(null);
    setBgPreview(null);
  }

  async function handleEdit(p: Pack) {
    setError("");
    setSaved(false);
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description ?? "");
    setAuthor(p.author_name ?? "");
    setClubId(p.club_id ?? "");
    setPackNivel(p.nivel ?? "iniciacion");
    setBgKey(p.background_key as BackgroundKey);
    setBgFile(null);
    setBgPath(p.background_url ?? null);
    setBgPreview(
      p.background_key === "custom" ? await backgroundUrl(p).catch(() => null) : null,
    );
    try {
      const qs = await listPackQuestions(p.id);
      setQuestions(qs as DraftQuestion[]);
    } catch {
      setError(t("pack.saveError"));
    }
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(p: Pack) {
    if (typeof window !== "undefined" && !window.confirm(t("pack.confirmDelete"))) return;
    try {
      await deletePack(p.id);
      setPacks((prev) => prev.filter((x) => x.id !== p.id));
      if (editingId === p.id) resetForm();
    } catch {
      setError(t("pack.saveError"));
    }
  }

  const trivialCount = questions.filter((q) => q.en_trivial).length;

  return (
    <main className="min-h-screen bg-[#071b1d] text-[#f4ead8]">
      {askMissing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-xl border border-[#e0a63c]/40 bg-[#0d2a2d] p-5 shadow-xl">
            <h2 className="text-lg font-bold text-[#e0a63c]">
              {locale === "en" ? "Sections without material" : "Secciones sin material"}
            </h2>
            <p className="mt-3 text-sm">
              {locale === "en"
                ? `The document has no material for: ${askMissing.labels}.`
                : `El documento no tiene material para: ${askMissing.labels}.`}
            </p>
            <p className="mt-2 text-sm">
              {locale === "en"
                ? "Add general (random) chess questions for these sections? If you say No, they will stay empty."
                : "¿Quieres añadir preguntas generales (aleatorias) de ajedrez para esas secciones? Si dices No, se quedarán sin preguntas."}
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-lg border border-[#f4ead8]/30 px-4 py-2 font-semibold"
                onClick={() => {
                  askMissing.resolve(false);
                  setAskMissing(null);
                }}
              >
                {locale === "en" ? "No, leave empty" : "No, dejar vacías"}
              </button>
              <button
                type="button"
                className="rounded-lg bg-[#e0a63c] px-4 py-2 font-semibold text-[#071b1d]"
                onClick={() => {
                  askMissing.resolve(true);
                  setAskMissing(null);
                }}
              >
                {locale === "en" ? "Yes, add" : "Sí, añadir"}
              </button>
            </div>
          </div>
        </div>
      )}
      <section className="mx-auto max-w-3xl px-5 py-10">
        <nav className="flex flex-wrap gap-3 text-sm font-semibold">
          <Link to="/" className="text-[#e0a63c] hover:underline">
            {t("nav.home")}
          </Link>
          <Link
            to="/tematico"
            search={{ pack: undefined }}
            className="text-[#e0a63c] hover:underline"
          >
            {t("theme.title")}
          </Link>
          <Link to="/torneo" className="text-[#e0a63c] hover:underline">
            {t("nav.tournament")}
          </Link>
          {isCreator && (
            <Link to="/preguntas" className="text-[#e0a63c] hover:underline">
              {t("nav.trivia")}
            </Link>
          )}
          <Link to="/clasificacion" className="text-[#e0a63c] hover:underline">
            {t("nav.leaderboard")}
          </Link>
        </nav>

        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("pack.title")}</h1>
        <p className="mt-2 text-[#f4ead8]/75">{t("pack.desc")}</p>

        <div className="mt-6 space-y-5 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">
              {editingId ? t("pack.editing") : t("pack.new")}
            </h2>
            {editingId && (
              <button
                onClick={resetForm}
                className="rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-3 py-1.5 text-sm font-semibold"
              >
                {t("pack.cancelEdit")}
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Labelled label={t("pack.name")}>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("pack.namePh")}
                className={inputCls}
              />
            </Labelled>
            <Labelled label={t("pack.author")}>
              <input value={author} onChange={(e) => setAuthor(e.target.value)} className={inputCls} />
            </Labelled>
          </div>

          <Labelled label={t("pack.description")}>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputCls}
            />
          </Labelled>

          <Labelled label={t("pack.club")}>
            <select value={clubId} onChange={(e) => setClubId(e.target.value)} className={inputCls}>
              <option value="">{t("pack.noClub")}</option>
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Labelled>

          <Labelled label={t("pack.level")}>
            <select
              value={packNivel}
              onChange={(e) => setPackNivel(e.target.value)}
              className={inputCls}
            >
              <option value="">{t("pack.pickLevel")}</option>
              {TRIVIA_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  {t(`lvl.${lv}`)}
                </option>
              ))}
            </select>
          </Labelled>

          <Labelled label={t("pack.source")}>
            <div className="flex flex-wrap gap-2">
              {(["file", "url", "text"] as SourceMode[]).map((m) => (
                <Toggle key={m} active={mode === m} onClick={() => setMode(m)}>
                  {m === "file"
                    ? t("pack.sourceFile")
                    : m === "url"
                      ? t("pack.sourceUrl")
                      : t("pack.sourceText")}
                </Toggle>
              ))}
            </div>
            <div className="mt-3">
              {mode === "file" && (
                <>
                  <input
                    type="file"
                    accept=".pgn,.txt,.md,.pdf,.epub,.html,.htm,image/*,video/*"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="w-full text-sm"
                  />
                  <p className="mt-1 text-xs text-[#f4ead8]/55">{t("pack.pickFile")}</p>
                </>
              )}
              {mode === "url" && (
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={t("pack.urlPh")}
                  className={inputCls}
                />
              )}
              {mode === "text" && (
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t("pack.textPh")}
                  rows={6}
                  className={inputCls}
                />
              )}
            </div>
          </Labelled>

          <div className="grid gap-3 sm:grid-cols-2">
            <Labelled label={t("pack.topic")}>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t("pack.topicPh")}
                className={inputCls}
              />
            </Labelled>
            <Labelled label={t("pack.count")}>
              <input
                type="number"
                min={6}
                max={48}
                step={6}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className={inputCls}
              />

            </Labelled>
          </div>

          <Labelled label={t("pack.genCategory")}>
            <select
              value={genCategory}
              onChange={(e) => setGenCategory(e.target.value)}
              className={inputCls}
            >
              <option value="">{t("pack.allCategories")}</option>
              {TRIVIA_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`cat.${c}`)}
                </option>
              ))}
            </select>
          </Labelled>

          <Labelled label={t("pack.background")}>
            <div className="flex flex-wrap gap-2">
              {BG_KEYS.map((k) => (
                <Toggle
                  key={k}
                  active={bgKey === k}
                  onClick={() => {
                    setBgKey(k);
                    if (k !== "custom") {
                      setBgFile(null);
                      setBgPath(null);
                      setBgPreview(null);
                    }
                  }}
                >
                  {t(`pack.bg.${k}`)}
                </Toggle>
              ))}
            </div>
            {bgKey === "custom" ? (
              <div className="mt-3">
                {savedBgs.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs uppercase tracking-wide text-[#e0a63c]">
                      {t("pack.bg.saved")}
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {savedBgs.map((b) => (
                        <button
                          key={b.path}
                          type="button"
                          title={b.name}
                          onClick={() => {
                            setBgFile(null);
                            setBgPath(b.path);
                            setBgPreview(b.url);
                          }}
                          className={`overflow-hidden rounded-lg border-2 ${
                            !bgFile && bgPath === b.path
                              ? "border-[#e0a63c]"
                              : "border-[#f4ead8]/20"
                          }`}
                        >
                          <img
                            src={b.url}
                            alt={b.name}
                            loading="lazy"
                            className="h-16 w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setBgFile(f);
                    if (f) setBgPath(null);
                    else setBgPreview(null);
                  }}
                  className="w-full text-sm"
                />
                {bgPreview && (
                  <img
                    src={bgPreview}
                    alt={t("pack.background")}
                    loading="lazy"
                    className="mt-2 h-28 w-full rounded-lg object-cover"
                  />
                )}
              </div>
            ) : (
              BACKGROUND_PRESETS[bgKey as Exclude<BackgroundKey, "custom">] && (
                <img
                  src={BACKGROUND_PRESETS[bgKey as Exclude<BackgroundKey, "custom">]!}
                  alt={t(`pack.bg.${bgKey}`)}
                  loading="lazy"
                  width={1536}
                  height={1024}
                  className="mt-3 h-28 w-full rounded-lg object-cover"
                />
              )
            )}
          </Labelled>

          <button
            onClick={handleGenerate}
            disabled={busy !== "idle"}
            className="rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a] disabled:opacity-60"
          >
            {busy === "ai" ? t("pack.generating") : t("pack.generate")}
          </button>

          {error && <p className="text-sm text-red-300">{error}</p>}
          {saved && (
            <p className="text-sm text-emerald-300">
              {editingId ? t("pack.updated") : t("pack.saved")}
            </p>
          )}
        </div>

        {questions.length > 0 && (
          <div className="mt-6 space-y-4 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
            <div>
              <h2 className="text-lg font-bold">{t("pack.review")}</h2>
              <p className="text-sm text-[#f4ead8]/70">{t("pack.reviewHint")}</p>
              <p className="mt-1 text-xs text-[#f4ead8]/55">{t("pack.boardHint")}</p>
              <p className="text-xs text-[#f4ead8]/55">{t("pack.toTrivialHint")}</p>
              <p className="mt-1 text-xs text-[#e0a63c]">
                {t("pack.trivialCount", { n: String(trivialCount) })}
              </p>
              <div className="mt-3">
                <button
                  onClick={handleGenerateMore}
                  disabled={busy !== "idle"}
                  className="rounded-xl border border-[#e0a63c]/50 bg-[#1d4b50] px-4 py-2 text-sm font-bold text-[#e0a63c] disabled:opacity-60"
                >
                  {busy === "ai" ? t("pack.generating") : t("pack.addMore")}
                </button>
                <p className="mt-1 text-xs text-[#f4ead8]/55">{t("pack.addMoreHint")}</p>
                {notice && <p className="mt-1 text-sm text-emerald-300">{notice}</p>}
              </div>
            </div>

            {questions.map((q, i) => (
              <div key={i} className="rounded-xl border border-[#f4ead8]/15 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-wide text-[#e0a63c]">
                    {t("pack.question")} {i + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#f4ead8]/70">
                      {(q.intentos ?? 0) > 0
                        ? t("pack.accuracy", {
                            p: String(Math.round((100 * (q.aciertos ?? 0)) / (q.intentos ?? 1))),
                            n: String(q.intentos ?? 0),
                          })
                        : t("pack.noStats")}
                    </span>
                    <button
                      onClick={() => setQuestions((prev) => prev.filter((_, j) => j !== i))}
                      className="text-xs text-red-300 hover:underline"
                    >
                      {t("pack.remove")}
                    </button>
                  </div>
                </div>

                <textarea
                  value={q.pregunta}
                  onChange={(e) => updateQuestion(i, { pregunta: e.target.value })}
                  rows={2}
                  className={`${inputCls} mt-2`}
                />
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <Labelled label={t("pack.level")}>
                    <select
                      value={q.nivel}
                      onChange={(e) => updateQuestion(i, { nivel: e.target.value })}
                      className={inputCls}
                    >
                      {TRIVIA_LEVELS.map((lv) => (
                        <option key={lv} value={lv}>
                          {t(`lvl.${lv}`)}
                        </option>
                      ))}
                    </select>
                  </Labelled>
                  <Labelled label={t("pack.category")}>
                    <select
                      value={
                        TRIVIA_CATEGORIES.includes(
                          q.categoria as (typeof TRIVIA_CATEGORIES)[number],
                        )
                          ? q.categoria
                          : ""
                      }
                      onChange={(e) => updateQuestion(i, { categoria: e.target.value || "Temático" })}
                      className={inputCls}
                    >
                      <option value="">{t("pack.noClub")}</option>
                      {TRIVIA_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {t(`cat.${c}`)}
                        </option>
                      ))}
                    </select>
                  </Labelled>
                  <Labelled label={t("pack.toTrivial")}>
                    <label className="mt-2 flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={q.en_trivial ?? false}
                        onChange={(e) => updateQuestion(i, { en_trivial: e.target.checked })}
                      />
                      {t("pack.toTrivial")}
                    </label>
                  </Labelled>
                </div>

                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <Labelled label={t("pack.fen")}>
                    <input
                      value={q.fen ?? ""}
                      onChange={(e) => updateQuestion(i, { fen: e.target.value })}
                      placeholder={t("pack.fenPh")}
                      className={inputCls}
                    />
                  </Labelled>
                  <Labelled label={t("pack.solution")}>
                    <input
                      value={q.solucion ?? ""}
                      onChange={(e) => updateQuestion(i, { solucion: e.target.value })}
                      placeholder="e2e4"
                      className={inputCls}
                    />
                  </Labelled>
                </div>
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBoardEditor((cur) => (cur === i ? null : i));
                      if (!q.fen) updateQuestion(i, { fen: "8/8/8/8/8/8/8/8 w - - 0 1" });
                    }}
                    className="rounded-lg border border-[#f4ead8]/30 bg-[#0d2c2f] px-3 py-1.5 text-xs font-semibold"
                  >
                    {boardEditor === i ? t("pack.hideBoard") : t("pack.editBoard")}
                  </button>
                </div>
                {boardEditor === i ? (
                  <div className="mt-2">
                    <BoardEditor
                      fen={q.fen || "8/8/8/8/8/8/8/8 w - - 0 1"}
                      onChange={(fen) => updateQuestion(i, { fen })}
                      label={t("pack.board")}
                      clearLabel={t("pack.clearBoard")}
                      eraseLabel={t("pack.erase")}
                      turnLabel={t("pack.turn")}
                      whiteLabel={t("pack.white")}
                      blackLabel={t("pack.black")}
                    />
                  </div>
                ) : (
                  q.fen &&
                  isValidFen(q.fen) && (
                    <div className="mt-2">
                      <ChessDiagram fen={q.fen} label={t("pack.board")} />
                    </div>
                  )
                )}

                <div className="mt-2 grid gap-2">
                  {q.opciones.map((o, j) => (
                    <div key={j} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${i}`}
                        checked={q.correcta === j}
                        onChange={() => updateQuestion(i, { correcta: j })}
                        aria-label={t("pack.correct")}
                      />
                      <input
                        value={o}
                        onChange={(e) => updateOption(i, j, e.target.value)}
                        className={inputCls}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <button
              onClick={() =>
                setQuestions((prev) => [
                  ...prev,
                  {
                    pregunta: "",
                    opciones: ["", "", "", ""],
                    correcta: 0,
                    categoria: "Temático",
                    nivel: "iniciacion",
                    fen: "",
                    solucion: "",
                    en_trivial: false,
                  },
                ])
              }
              className="rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-3 py-2 text-sm font-semibold"
            >
              {t("pack.addQuestion")}
            </button>

            <div>
              <button
                onClick={handleSave}
                disabled={busy !== "idle"}
                className="rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a] disabled:opacity-60"
              >
                {busy === "save"
                  ? t("pack.saving")
                  : editingId
                    ? t("pack.update")
                    : t("pack.save")}
              </button>
            </div>
          </div>
        )}

        <div className="mt-8">
          <h2 className="text-lg font-bold">{t("pack.list")}</h2>
          {packs.length === 0 ? (
            <p className="mt-2 text-sm text-[#f4ead8]/70">{t("pack.empty")}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {packs.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f4ead8]/15 bg-black/25 p-3"
                >
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    {p.description && (
                      <p className="text-sm text-[#f4ead8]/65">{p.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to="/tematico"
                      search={{ pack: p.id }}
                      className="rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-3 py-1.5 text-sm font-semibold"
                    >
                      {t("pack.play")}
                    </Link>
                    {(isCreator || owned.includes(p.id)) && (
                      <>
                        <button
                          onClick={() => handleEdit(p)}
                          className="rounded-lg border border-[#f4ead8]/30 bg-[#0d2c2f] px-3 py-1.5 text-sm font-semibold"
                        >
                          {t("pack.edit")}
                        </button>
                        <button
                          onClick={() => handleDelete(p)}
                          className="rounded-lg border border-red-400/40 bg-red-900/30 px-3 py-1.5 text-sm font-semibold text-red-200"
                        >
                          {t("pack.delete")}
                        </button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}

const inputCls =
  "w-full rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2 text-[#f4ead8]";

function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="text-xs uppercase tracking-wide text-[#e0a63c]">{label}</span>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Toggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
        active
          ? "border-[#e0a63c] bg-[#e0a63c] text-[#25150a]"
          : "border-[#f4ead8]/25 bg-[#0d2c2f] text-[#f4ead8]"
      }`}
    >
      {children}
    </button>
  );
}
