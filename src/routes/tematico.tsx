import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { ChessDiagram } from "../components/ChessDiagram";
import { useI18n } from "../lib/i18n";
import { translateQuestions } from "../lib/translate";
import { TIME_OPTIONS, useQuestionTimer } from "../lib/timer";
import { RewardedAdModal, showNativeAd } from "../lib/rewarded";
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
  const { t, locale } = useI18n();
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
  const [limit, setLimit] = useState(0);
  const [move, setMove] = useState<string | null>(null);
  const [retries, setRetries] = useState(0);
  const [adUsed, setAdUsed] = useState(false);

  const [rewardOpen, setRewardOpen] = useState(false);
  const grantRetry = () => {
    setPicked(null);
    setMove(null);
    setAdUsed(true);
    setRetries((r) => r + 1);
  };
  const requestReward = () => {
    if (showNativeAd(grantRetry)) return;
    setRewardOpen(true);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.onRewardedCompleted = undefined;
    };
  }, []);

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
      .then(async ([qs, url]) => {
        const localized = (await translateQuestions(qs as never, locale)) as typeof qs;
        setPack(found);
        setQuestions(shuffle(localized));
        setBg(url);
        setIndex(0);
        setPicked(null);
        setCorrect(0);
        setDone(false);
      })
      .catch(() => setQuestions([]))
      .finally(() => setLoading(false));
  }, [packId, packs, locale]);

  const q = questions[index];
  const boardMode = Boolean(q?.fen && q?.solucion);

  const left = useQuestionTimer(
    limit,
    `${packId ?? ""}-${index}-${retries}`,
    Boolean(packId) && !loading && !done && !!q && picked === null,
    () => setPicked(-1),
  );

  function report(ok: boolean) {
    if (!q?.id) return;
    void import("../lib/packs").then(({ recordPackAnswer }) =>
      recordPackAnswer(q.id!, ok).catch(() => {}),
    );
  }

  function answer(i: number) {
    if (picked !== null || !q) return;
    setPicked(i);
    const ok = i === q.correcta;
    if (ok) setCorrect((c) => c + 1);
    report(ok);
  }

  function answerMove(played: string, ok: boolean) {
    if (picked !== null || !q) return;
    setMove(played);
    setPicked(ok ? q.correcta : -2);
    if (ok) setCorrect((c) => c + 1);
    report(ok);
  }

  function next() {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setPicked(null);
      setMove(null);
      setAdUsed(false);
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
              <div className="mt-4">
                <p className="text-xs uppercase tracking-wide text-[#e0a63c]">{t("time.label")}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TIME_OPTIONS.map((s2) => (
                    <button
                      key={s2}
                      type="button"
                      onClick={() => setLimit(s2)}
                      className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                        limit === s2
                          ? "border-[#e0a63c] bg-[#e0a63c] text-[#25150a]"
                          : "border-[#f4ead8]/25 bg-[#0d2c2f] text-[#f4ead8]"
                      }`}
                    >
                      {s2 === 0 ? t("time.none") : t("time.seconds", { n: String(s2) })}
                    </button>
                  ))}
                </div>
              </div>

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
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-wide text-[#e0a63c]">
                  {pack?.name} · {index + 1}/{questions.length}
                </p>
                {left !== null && (
                  <span
                    className={`rounded-lg px-2 py-1 text-sm font-bold ${
                      left <= 5 ? "bg-red-900/60 text-red-200" : "bg-black/40 text-[#f4ead8]"
                    }`}
                  >
                    {t("time.left", { n: String(left) })}
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-lg font-bold">{q.pregunta}</h2>
              {q.fen && (
                <div className="mt-4">
                  <ChessDiagram
                    fen={q.fen}
                    solution={q.solucion ?? null}
                    disabled={picked !== null}
                    onMove={answerMove}
                    result={
                      picked === null ? null : picked === q.correcta ? "correct" : "wrong"
                    }
                    label={q.pregunta}
                  />
                  {boardMode && picked === null && (
                    <p className="mt-2 text-sm text-[#f4ead8]/70">{t("board.play")}</p>
                  )}
                  {boardMode && move && (
                    <p className="mt-1 text-sm text-[#f4ead8]/70">
                      {t("board.yourMove", { m: move })}
                    </p>
                  )}
                </div>
              )}
              <div className={`mt-4 grid gap-2 ${boardMode ? "hidden" : ""}`}>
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
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm">
                    {picked === q.correcta
                      ? t("theme.correct")
                      : boardMode
                        ? t("board.solution", { m: q.solucion ?? "" })
                        : picked === -1
                          ? t("time.out")
                          : t("theme.wrong", { a: q.opciones[q.correcta] ?? "" })}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {picked !== q.correcta && !adUsed && (
                      <button
                        onClick={() => requestReward()}
                        className="rounded-lg border border-[#e0a63c] px-4 py-2 font-bold text-[#e0a63c] hover:bg-[#e0a63c]/10"
                      >
                        {t("reward.watch")}
                      </button>
                    )}
                    <button
                      onClick={next}
                      className="rounded-lg bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-4 py-2 font-bold text-[#25150a]"
                    >
                      {t("theme.next")}
                    </button>
                  </div>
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
      <RewardedAdModal
        open={rewardOpen}
        onClose={() => setRewardOpen(false)}
        onReward={() => {
          setPicked(null);
          setMove(null);
          setAdUsed(true);
          setRetries((r) => r + 1);
        }}
        loadingMessage={t("reward.loading")}
        waitMessage={t("reward.wait")}
        placeholderMessage={t("reward.placeholder")}
        grantedMessage={t("reward.granted")}
        closeLabel={t("reward.close")}
      />
    </main>
  );
}
