import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import ChessDiagram, { isValidFen } from "../components/ChessDiagram";
import { BoardEditor } from "../components/BoardEditor";
import { useI18n } from "../lib/i18n";
import { useCreator, signOut } from "../lib/auth";

import {
  TRIVIA_CATEGORIES,
  TRIVIA_LEVELS,
  deleteTriviaQuestion,
  listTriviaQuestions,
  saveTriviaQuestion,
  type TriviaQuestion,
} from "../lib/trivia";

export const Route = createFileRoute("/preguntas")({
  head: () => ({
    meta: [
      { title: "Editor de preguntas del Trivial — Camino a la Maestría" },
      {
        name: "description",
        content:
          "Edita, añade u oculta las preguntas del Trivial de ajedrez por niveles: iniciación, básico 1 y 2, medio, avanzado y experto.",
      },
      {
        property: "og:title",
        content: "Editor de preguntas del Trivial — Camino a la Maestría",
      },
      {
        property: "og:description",
        content:
          "Personaliza el banco oficial de preguntas del Trivial de ajedrez por nivel y categoría.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PreguntasPage,
});

const inputCls =
  "w-full rounded-lg border border-[#f4ead8]/25 bg-black/40 px-3 py-2 text-sm text-[#f4ead8] outline-none focus:border-[#e0a63c]";

function PreguntasPage() {
  const { t } = useI18n();
  const { loading, email, isCreator } = useCreator();

  if (loading) {
    return (
      <main className="min-h-screen bg-[#071b1d] px-5 py-16 text-[#f4ead8]">
        <p className="mx-auto max-w-3xl text-sm text-[#f4ead8]/70">{t("auth.loading")}</p>
      </main>
    );
  }

  if (!isCreator) {
    return (
      <main className="min-h-screen bg-[#071b1d] px-5 py-16 text-[#f4ead8]">
        <div className="mx-auto max-w-md">
          <h1 className="text-2xl font-extrabold">{t("trivia.title")}</h1>
          <p className="mt-3 text-sm text-[#f4ead8]/80">
            {email ? t("auth.notCreator") : t("auth.needLogin")}
          </p>
          <div className="mt-5 flex flex-wrap gap-3 text-sm font-semibold">
            {!email && (
              <Link
                to="/auth"
                className="rounded-full bg-[#e0a63c] px-4 py-2 font-bold text-[#071b1d]"
              >
                {t("auth.signIn")}
              </Link>
            )}
            {email && (
              <button
                type="button"
                onClick={() => void signOut()}
                className="rounded-full border border-[#f4ead8]/30 px-4 py-2"
              >
                {t("auth.signOut")}
              </button>
            )}
            <Link to="/" className="px-2 py-2 text-[#e0a63c] hover:underline">
              {t("nav.home")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <TriviaEditor />;
}

function TriviaEditor() {

  const { t } = useI18n();
  const [all, setAll] = useState<TriviaQuestion[]>([]);
  const [level, setLevel] = useState<string>(TRIVIA_LEVELS[0]);
  const [cat, setCat] = useState<string>("todas");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [boardEditor, setBoardEditor] = useState<number | null>(null);

  useEffect(() => {
    listTriviaQuestions()
      .then(setAll)
      .catch(() => setError(t("trivia.loadError")))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = useMemo(
    () => all.filter((q) => q.nivel === level && (cat === "todas" || q.categoria === cat)),
    [all, level, cat],
  );

  function patch(target: TriviaQuestion, changes: Partial<TriviaQuestion>) {
    setAll((prev) => prev.map((q) => (q === target ? { ...q, ...changes } : q)));
  }

  async function handleSave(q: TriviaQuestion) {
    setError("");
    setNotice("");
    const opciones = q.opciones.map((o) => o.trim()).filter(Boolean);
    if (q.pregunta.trim().length < 5 || opciones.length < 2) {
      setError(t("trivia.invalid"));
      return;
    }
    setBusy(q.baseKey ?? q.id ?? q.pregunta);
    try {
      const res = await saveTriviaQuestion({
        ...q,
        opciones,
        correcta: Math.min(q.correcta, opciones.length - 1),
      });
      setAll((prev) =>
        prev.map((x) => (x === q ? { ...x, id: res.id, opciones, isBase: false } : x)),
      );
      setNotice(t("trivia.saved"));
    } catch {
      setError(t("trivia.saveError"));
    } finally {
      setBusy(null);
    }
  }

  async function handleReset(q: TriviaQuestion) {
    if (!q.id) return;
    setBusy(q.id);
    try {
      await deleteTriviaQuestion(q.id);
      const fresh = await listTriviaQuestions();
      setAll(fresh);
      setNotice(t("trivia.reset"));
    } catch {
      setError(t("trivia.saveError"));
    } finally {
      setBusy(null);
    }
  }

  function handleAdd() {
    setNotice("");
    setAll((prev) => [
      {
        id: null,
        baseKey: null,
        categoria: cat === "todas" ? TRIVIA_CATEGORIES[0] : cat,
        nivel: level,
        pregunta: "",
        opciones: ["", "", "", ""],
        correcta: 0,
        hidden: false,
        isBase: false,
      },
      ...prev,
    ]);
  }

  return (
    <main className="min-h-screen bg-[#071b1d] text-[#f4ead8]">
      <section className="mx-auto max-w-3xl px-5 py-10">
        <nav className="flex flex-wrap gap-3 text-sm font-semibold">
          <Link to="/" className="text-[#e0a63c] hover:underline">
            {t("nav.home")}
          </Link>
          <Link to="/packs" className="text-[#e0a63c] hover:underline">
            {t("nav.packs")}
          </Link>
          <Link to="/torneo" className="text-[#e0a63c] hover:underline">
            {t("nav.tournament")}
          </Link>
          <Link to="/clasificacion" className="text-[#e0a63c] hover:underline">
            {t("nav.leaderboard")}
          </Link>
        </nav>

        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("trivia.title")}</h1>
        <p className="mt-2 text-[#f4ead8]/75">{t("trivia.desc")}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {TRIVIA_LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${
                level === l
                  ? "bg-[#e0a63c] text-[#071b1d]"
                  : "border border-[#f4ead8]/25 text-[#f4ead8]/80"
              }`}
            >
              {t(`lvl.${l}`)}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            className={`${inputCls} max-w-xs`}
            aria-label={t("trivia.category")}
          >
            <option value="todas">{t("trivia.allCategories")}</option>
            {TRIVIA_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`cat.${c}`)}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAdd}
            className="rounded-full bg-[#e0a63c] px-4 py-2 text-sm font-bold text-[#071b1d]"
          >
            {t("trivia.add")}
          </button>
          <span className="text-sm text-[#f4ead8]/60">
            {t("trivia.count", { n: String(visible.length) })}
          </span>
        </div>

        {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
        {notice && <p className="mt-4 text-sm text-emerald-300">{notice}</p>}
        {loading && <p className="mt-6 text-sm text-[#f4ead8]/70">…</p>}

        <div className="mt-5 space-y-4">
          {visible.map((q, index) => (
            <article
              key={`${q.id ?? q.baseKey ?? "new"}-${index}`}
              className="rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-[#f4ead8]/10 px-3 py-1 font-semibold">
                  {q.isBase ? t("trivia.original") : t("trivia.custom")}
                </span>
                {q.hidden && (
                  <span className="rounded-full bg-red-500/20 px-3 py-1 font-semibold text-red-200">
                    {t("trivia.hiddenTag")}
                  </span>
                )}
              </div>

              <textarea
                value={q.pregunta}
                onChange={(e) => patch(q, { pregunta: e.target.value })}
                rows={2}
                placeholder={t("trivia.questionPlaceholder")}
                className={`${inputCls} mt-3`}
              />

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.opciones.map((o, j) => (
                  <label key={j} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`ok-${index}`}
                      checked={q.correcta === j}
                      onChange={() => patch(q, { correcta: j })}
                      aria-label={t("trivia.correct")}
                    />
                    <input
                      value={o}
                      onChange={(e) =>
                        patch(q, {
                          opciones: q.opciones.map((x, k) => (k === j ? e.target.value : x)),
                        })
                      }
                      className={inputCls}
                    />
                  </label>
                ))}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <input
                  value={q.fen ?? ""}
                  onChange={(e) => patch(q, { fen: e.target.value })}
                  placeholder={t("pack.fenPh")}
                  aria-label={t("pack.fen")}
                  className={inputCls}
                />
                <input
                  value={q.solucion ?? ""}
                  onChange={(e) => patch(q, { solucion: e.target.value })}
                  placeholder="e2e4"
                  aria-label={t("pack.solution")}
                  className={inputCls}
                />
              </div>
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBoardEditor((cur) => (cur === index ? null : index));
                    if (!q.fen) patch(q, { fen: "8/8/8/8/8/8/8/8 w - - 0 1" });
                  }}
                  className="rounded-lg border border-[#f4ead8]/30 bg-[#0d2c2f] px-3 py-1.5 text-xs font-semibold"
                >
                  {boardEditor === index ? t("pack.hideBoard") : t("pack.editBoard")}
                </button>
              </div>
              {boardEditor === index ? (
                <div className="mt-3">
                  <BoardEditor
                    fen={q.fen || "8/8/8/8/8/8/8/8 w - - 0 1"}
                    onChange={(fen) => patch(q, { fen })}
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
                  <div className="mt-3">
                    <ChessDiagram fen={q.fen} label={t("pack.fen")} />
                  </div>
                )
              )}
              <p className="mt-2 text-xs text-[#f4ead8]/50">{t("pack.boardHint")}</p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  value={q.categoria}
                  onChange={(e) => patch(q, { categoria: e.target.value })}
                  className={`${inputCls} max-w-[12rem]`}
                  aria-label={t("trivia.category")}
                >
                  {TRIVIA_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {t(`cat.${c}`)}
                    </option>
                  ))}
                </select>
                <select
                  value={q.nivel}
                  onChange={(e) => patch(q, { nivel: e.target.value })}
                  className={`${inputCls} max-w-[12rem]`}
                  aria-label={t("trivia.level")}
                >
                  {TRIVIA_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {t(`lvl.${l}`)}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={q.hidden}
                    onChange={(e) => patch(q, { hidden: e.target.checked })}
                  />
                  {t("trivia.hide")}
                </label>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleSave(q)}
                  className="rounded-full bg-[#e0a63c] px-4 py-2 text-sm font-bold text-[#071b1d] disabled:opacity-50"
                >
                  {t("trivia.save")}
                </button>
                {!q.isBase && q.id && q.baseKey && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => handleReset(q)}
                    className="rounded-full border border-[#f4ead8]/30 px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    {t("trivia.restore")}
                  </button>
                )}
                {!q.baseKey && q.id && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => handleReset(q)}
                    className="rounded-full border border-red-400/40 px-4 py-2 text-sm font-semibold text-red-200 disabled:opacity-50"
                  >
                    {t("trivia.delete")}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>

        <p className="mt-6 text-xs text-[#f4ead8]/50">{t("trivia.hint")}</p>
      </section>
    </main>
  );
}
