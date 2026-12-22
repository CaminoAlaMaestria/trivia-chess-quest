import { createFileRoute, Link } from "@tanstack/react-router";

import { useI18n } from "../lib/i18n";
import { useCreator } from "../lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Camino a la Maestría — Trivial de Ajedrez" },
      {
        name: "description",
        content:
          "Trivial de ajedrez en español: 120 preguntas, 6 categorías, quesitos, niveles Iniciación y Avanzado con diagramas. Paquete listo para AppCreator24.",
      },
      { property: "og:title", content: "Camino a la Maestría — Trivial de Ajedrez" },
      {
        property: "og:description",
        content:
          "Juego tipo Trivial Pursuit con dinámica de ajedrez: tablero circular, ruleta y quesitos. Descarga el paquete para AppCreator24.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "alternate", hrefLang: "es", href: "/" },
      { rel: "alternate", hrefLang: "en", href: "/?lang=en" },
      { rel: "alternate", hrefLang: "x-default", href: "/" },
    ],
  }),
  component: Index,
});

function Index() {
  const { isCreator } = useCreator();
  const { locale, setLocale, t } = useI18n();

  const cats = [
    { key: "category.historia", c: "#a855f7" },
    { key: "category.historicos", c: "#3b82f6" },
    { key: "category.actuales", c: "#f97316" },
    { key: "category.reglas", c: "#22c55e" },
    { key: "category.teoria", c: "#eab308" },
    { key: "category.problemas", c: "#ef4444" },
  ];

  const toggleLang = () => setLocale(locale === "es" ? "en" : "es");

  return (
    <main className="min-h-screen bg-[#071b1d] text-[#f4ead8]">
      <section className="mx-auto max-w-5xl px-5 pb-10 pt-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <p className="text-xs font-bold tracking-[0.2em] text-[#e0a63c]">
            {t("tagline")}
          </p>
          <button
            onClick={toggleLang}
            className="rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-3 py-1.5 text-sm font-semibold hover:bg-[#1d4b50]/80"
          >
            {t("switch.lang")}
          </button>
        </div>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">
          {t("title")}
        </h1>
        <p className="mt-3 max-w-2xl text-[#f4ead8]/80">{t("intro")}</p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={`/juego/index.html?lang=${locale}`}
            className="rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
          >
            {t("fullscreen")}
          </a>

          <Link
            to="/torneo"
            className="rounded-xl border border-[#f4ead8]/30 bg-[#1d4b50] px-5 py-3 font-bold"
          >
            {t("nav.tournament")}
          </Link>
          <Link
            to="/clasificacion"
            className="rounded-xl border border-[#f4ead8]/30 bg-[#1d4b50] px-5 py-3 font-bold"
          >
            {t("nav.leaderboard")}
          </Link>
          <Link
            to="/packs"
            className="rounded-xl border border-[#f4ead8]/30 bg-[#1d4b50] px-5 py-3 font-bold"
          >
            {t("nav.packs")}
          </Link>
          <Link
            to="/tematico"
            search={{ pack: undefined }}
            className="rounded-xl border border-[#f4ead8]/30 bg-[#1d4b50] px-5 py-3 font-bold"
          >
            {t("theme.title")}
          </Link>
          {isCreator && (
            <Link
              to="/preguntas"
              className="rounded-xl border border-[#f4ead8]/30 bg-[#1d4b50] px-5 py-3 font-bold"
            >
              {t("nav.trivia")}
            </Link>
          )}
        </div>




        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {cats.map((c) => (
            <li key={c.key} className="flex items-center gap-2">
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm"
                style={{ backgroundColor: c.c }}
              />
              {t(c.key)}
            </li>
          ))}
        </ul>

        <div className="mt-8 overflow-hidden rounded-2xl border border-[#f4ead8]/20 bg-black/30">
          <iframe
            key={locale}
            src={`/juego/index.html?lang=${locale}`}
            title={t("title")}
            className="h-[720px] w-full"
          />
        </div>

        <p className="mt-6 text-sm text-[#f4ead8]/60">{t("footer")}</p>

        <footer className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#f4ead8]/20 pt-4 text-sm">
          <a
            href="https://shadow-codes-estudio.vercel.app/privacidad/trivial-chess"
            className="text-[#e0a63c] underline-offset-4 hover:underline"
          >
            Política de privacidad
          </a>
          <a
            href="https://shadow-codes-estudio.vercel.app/terminos/trivial-chess"
            className="text-[#e0a63c] underline-offset-4 hover:underline"
          >
            Términos de uso
          </a>
          <a
            href="mailto:shadow.codes.estudio@gmail.com"
            className="text-[#e0a63c] underline-offset-4 hover:underline"
          >
            Contacto
          </a>
        </footer>
      </section>
    </main>
  );
}
