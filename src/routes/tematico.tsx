import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { useI18n } from "../lib/i18n";
import { shuffle } from "../lib/questions";
import {
  backgroundUrl,
  listPackQuestions,
  listPacks,
  type Pack,
  type PackQuestion,
} from "../lib/packs";

export const Route = createFileRoute("/tematico")({
  validateSearch: (search: Record<string, unknown>) => ({
    pack: typeof search["pack"] === "string" ? (search["pack"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Partida temática — Camino a la Maestría" },
      {
        name: "description",
        content:
          "Juega partidas temáticas de ajedrez con packs de preguntas creados desde PGN, PDF, vídeo o enlaces web.",
      },
      { property: "og:title", content: "Partida temática — Camino a la Maestría" },
      {
        property: "og:description",
        content:
          "Elige un pack temático de tu club y responde preguntas de ajedrez con fondos personalizados.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ThemedPage,
});

function ThemedPage() {
  const { t } = useI18n();
  const navigate = useNavigate({ from: "/tematico" });
  const { pack: packId } = Route.useSearch();

  const [packs, setPacks] = useState<Pack[]>([]);
  const [pack, setPack] = useState<Pack | null>(null);
  const [bg, setBg] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PackQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    listPacks().then(setPacks).catch(() => setPacks([]));
  }, []);

  useEffect(() => {
    if (!packId) {
      setPack(null);
      setQuestions([]);
      setBg(null);
      return;
    }
    setLoading(true);
    const found = packs.find((p) => p.id === packId) ?? null;
    Promise.all([listPackQuestions(packId), found ? backgroundUrl(found) : Promise.resolve(null)])
      .then(([qs, url]) => {
        setPack(found);
        setQuestions(shuffle(qs));
        setBg(url);
        setIndex(0);
        setPicked(null);
        setCorrect(0);
        setDone(false);
      })
      .catch(() => setQuestions([]))
      .finally(() => setLoading(false));
  }, [packId, packs]);

  const q = questions[index];

  function answer(i: number) {
    if (picked !== null || !q) return;
    setPicked(i);
    if (i === q.correcta) setCorrect((c) => c + 1);
  }

  function next() {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setPicked(null);
    } else {
      setDone(true);
    }
  }

  return (
    <main
      className="min-h-screen bg-[#071b1d] bg-cover bg-center text-[#f4ead8]"
      style={bg ? { backgroundImage: `url(${bg})` } : undefined}
    >
      <div className="min-h-screen bg-[#071b1d]/80">
        <section className="mx-auto max-w-3xl px-5 py-10">
          <nav className="flex flex-wrap gap-3 text-sm font-semibold">
            <Link to="/" className="text-[#e0a63c] hover:underline">
              {t("nav.home")}
            </Link>
            <Link to="/packs" className="text-[#e0a63c] hover:underline">
              {t("pack.title")}
            </Link>
            <Link to="/clasificacion" className="text-[#e0a63c] hover:underline">
              {t("nav.leaderboard")}
            </Link>
          </nav>

          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("theme.title")}</h1>
          <p className="mt-2 text-[#f4ead8]/75">{t("theme.desc")}</p>

          {!packId && (
            <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/40 p-5">
              <p className="text-xs uppercase tracking-wide text-[#e0a63c]">
                {t("theme.choose")}
              </p>
              {packs.length === 0 ? (
                <p className="mt-2 text-sm text-[#f4ead8]/70">{t("pack.empty")}</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {packs.map((p) => (
                    <li key={p.id}>
                      <button
                        onClick={() => navigate({ search: { pack: p.id } })}
                        className="w-full rounded-xl border border-[#f4ead8]/20 bg-[#0d2c2f] px-3 py-2 text-left font-semibold hover:border-[#e0a63c]"
                      >
                        {p.name}
                        {p.description ? (
                          <span className="block text-sm font-normal text-[#f4ead8]/65">
                            {p.description}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to="/packs"
                className="mt-4 inline-block rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
              >
                {t("pack.new")}
              </Link>
            </div>
          )}

          {packId && loading && <p className="mt-6">{t("pack.loading")}</p>}

          {packId && !loading && !done && q && (
            <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/50 p-5">
              <p className="text-xs uppercase tracking-wide text-[#e0a63c]">
                {pack?.name} · {index + 1}/{questions.length}
              </p>
              <h2 className="mt-3 text-lg font-bold">{q.pregunta}</h2>
              <div className="mt-4 grid gap-2">
                {q.opciones.map((o, i) => {
                  const isCorrect = i === q.correcta;
                  const chosen = picked === i;
                  const state =
                    picked === null
                      ? "border-[#f4ead8]/25 bg-[#0d2c2f]"
                      : isCorrect
                        ? "border-emerald-400/60 bg-emerald-900/50"
                        : chosen
                          ? "border-red-400/60 bg-red-900/50"
                          : "border-[#f4ead8]/15 bg-[#0d2c2f]/60 opacity-70";
                  return (
                    <button
                      key={i}
                      onClick={() => answer(i)}
                      className={`rounded-lg border px-3 py-2 text-left ${state}`}
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
              {picked !== null && (
                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="text-sm">
                    {picked === q.correcta
                      ? t("theme.correct")
                      : t("theme.wrong", { a: q.opciones[q.correcta] ?? "" })}
                  </p>
                  <button
                    onClick={next}
                    className="rounded-lg bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-4 py-2 font-bold text-[#25150a]"
                  >
                    {t("theme.next")}
                  </button>
                </div>
              )}
            </div>
          )}

          {packId && !loading && questions.length === 0 && (
            <p className="mt-6 text-sm text-[#f4ead8]/70">{t("pack.empty")}</p>
          )}

          {done && (
            <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/50 p-5">
              <h2 className="text-xl font-bold">{t("theme.finished")}</h2>
              <p className="mt-2 text-lg font-extrabold text-[#e0a63c]">
                {t("theme.score", { n: String(correct), total: String(questions.length) })}
              </p>
              <button
                onClick={() => navigate({ search: { pack: undefined } })}
                className="mt-4 rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
              >
                {t("theme.again")}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
