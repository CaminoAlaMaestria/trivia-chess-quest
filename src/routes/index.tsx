import { createFileRoute } from "@tanstack/react-router";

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
  }),
  component: Index,
});

const CATS = [
  { n: "Historia del ajedrez", c: "#a855f7" },
  { n: "Jugadores históricos", c: "#3b82f6" },
  { n: "Jugadores actuales", c: "#f97316" },
  { n: "Reglas del ajedrez", c: "#22c55e" },
  { n: "Teoría de ajedrez", c: "#eab308" },
  { n: "Problemas de ajedrez", c: "#ef4444" },
];

function Index() {
  return (
    <main className="min-h-screen bg-[#071b1d] text-[#f4ead8]">
      <section className="mx-auto max-w-5xl px-5 py-10">
        <p className="text-xs font-bold tracking-[0.2em] text-[#e0a63c]">
          TRIVIAL PURSUIT × AJEDREZ · ESPAÑOL
        </p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">
          Camino a la Maestría
        </h1>
        <p className="mt-3 max-w-2xl text-[#f4ead8]/80">
          Tablero circular con ruleta, 6 quesitos por categoría y casillas sede. Juega de
          1 a 4 jugadores: consigue los 6 quesitos (en las sedes o acertando 3 preguntas
          seguidas, que dan el quesito del color de la casilla), vuelve a la casilla de
          salida del peón, sube por el radio central hasta el centro y acierta la pregunta
          final al azar para ganar. 6 niveles con tiempo por pregunta —Iniciación 60s (peón
          ♟), Básico 1 50s (caballo ♞), Básico 2 40s (alfil ♝), Medio 40s (torre ♜),
          Avanzado 30s (dama ♛) y Experto 20s (rey ♚)— y una vitrina donde se guardan los
          trofeos de pieza que vas ganando.
        </p>




        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/trivial-ajedrez.zip"
            download
            className="rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
          >
            Descargar trivial-ajedrez.zip
          </a>
          <a
            href="/juego/index.html"
            className="rounded-xl border border-[#f4ead8]/30 bg-[#1d4b50] px-5 py-3 font-bold"
          >
            Abrir a pantalla completa
          </a>
        </div>

        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {CATS.map((c) => (
            <li key={c.n} className="flex items-center gap-2">
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm"
                style={{ backgroundColor: c.c }}
              />
              {c.n}
            </li>
          ))}
        </ul>

        <div className="mt-8 overflow-hidden rounded-2xl border border-[#f4ead8]/20 bg-black/30">
          <iframe
            src="/juego/index.html"
            title="Juego Camino a la Maestría"
            className="h-[720px] w-full"
          />
        </div>

        <p className="mt-6 text-sm text-[#f4ead8]/60">
          El zip incluye el juego, el banco de preguntas, los permisos de Android para
          AppCreator24 y el workflow de GitHub Actions (cron 20:00 UTC).
        </p>
      </section>
    </main>
  );
}
