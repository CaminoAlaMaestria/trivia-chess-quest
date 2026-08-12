import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { useI18n } from "../lib/i18n";
import { buildClubRanking, listClubs, listScores } from "../lib/clubs";

export const Route = createFileRoute("/clasificacion")({
  head: () => ({
    meta: [
      { title: "Clasificación de clubes — Camino a la Maestría" },
      {
        name: "description",
        content:
          "Ranking online de clubes y escuelas de ajedrez según las puntuaciones de sus jugadores en el trivial Camino a la Maestría.",
      },
      { property: "og:title", content: "Clasificación de clubes — Camino a la Maestría" },
      {
        property: "og:description",
        content:
          "Tabla compartida con los puntos de cada club o escuela de ajedrez en el trivial Camino a la Maestría.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Leaderboard,
});

function Leaderboard() {
  const { t } = useI18n();

  const query = useQuery({
    queryKey: ["leaderboard"],
    queryFn: async () => {
      const [clubs, scores] = await Promise.all([listClubs(), listScores()]);
      return { ranking: buildClubRanking(clubs, scores), clubs, scores };
    },
  });

  const clubName = (id: string) =>
    query.data?.clubs.find((c) => c.id === id)?.name ?? "—";

  return (
    <main className="min-h-screen bg-[#071b1d] text-[#f4ead8]">
      <section className="mx-auto max-w-4xl px-5 py-10">
        <Nav />
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("lb.title")}</h1>
        <p className="mt-2 text-[#f4ead8]/75">{t("lb.desc")}</p>

        <div className="mt-4">
          <button
            onClick={() => query.refetch()}
            className="rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-3 py-1.5 text-sm font-semibold"
          >
            {t("lb.refresh")}
          </button>
        </div>

        {query.isLoading && <p className="mt-6 text-sm">{t("lb.loading")}</p>}
        {query.isError && <p className="mt-6 text-sm text-red-300">{t("lb.error")}</p>}

        {query.data && query.data.ranking.length === 0 && (
          <p className="mt-6 rounded-xl border border-[#f4ead8]/20 bg-black/30 p-5 text-sm">
            {t("lb.empty")}
          </p>
        )}

        {query.data && query.data.ranking.length > 0 && (
          <div className="mt-6 overflow-x-auto rounded-2xl border border-[#f4ead8]/20 bg-black/30">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#1d4b50]/60 text-xs uppercase tracking-wide text-[#e0a63c]">
                <tr>
                  <th className="px-4 py-3">{t("lb.rank")}</th>
                  <th className="px-4 py-3">{t("lb.club")}</th>
                  <th className="px-4 py-3 text-right">{t("lb.total")}</th>
                  <th className="px-4 py-3 text-right">{t("lb.best")}</th>
                  <th className="px-4 py-3 text-right">{t("lb.playersCol")}</th>
                  <th className="px-4 py-3 text-right">{t("lb.entries")}</th>
                </tr>
              </thead>
              <tbody>
                {query.data.ranking.map((row, i) => (
                  <tr key={row.club.id} className="border-t border-[#f4ead8]/10">
                    <td className="px-4 py-3 font-bold text-[#e0a63c]">{i + 1}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold">{row.club.name}</span>
                      {(row.club.city || row.club.country) && (
                        <span className="block text-xs text-[#f4ead8]/60">
                          {[row.club.city, row.club.country].filter(Boolean).join(", ")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-bold">{row.total}</td>
                    <td className="px-4 py-3 text-right">{row.best}</td>
                    <td className="px-4 py-3 text-right">{row.players}</td>
                    <td className="px-4 py-3 text-right">{row.entries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {query.data && query.data.scores.length > 0 && (
          <>
            <h2 className="mt-10 text-xl font-bold">{t("lb.topPlayers")}</h2>
            <div className="mt-3 overflow-x-auto rounded-2xl border border-[#f4ead8]/20 bg-black/30">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#1d4b50]/60 text-xs uppercase tracking-wide text-[#e0a63c]">
                  <tr>
                    <th className="px-4 py-3">{t("lb.rank")}</th>
                    <th className="px-4 py-3">{t("lb.player")}</th>
                    <th className="px-4 py-3">{t("lb.club")}</th>
                    <th className="px-4 py-3">{t("lb.mode")}</th>
                    <th className="px-4 py-3 text-right">{t("lb.points")}</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.scores.slice(0, 25).map((s, i) => (
                    <tr key={s.id} className="border-t border-[#f4ead8]/10">
                      <td className="px-4 py-3 font-bold text-[#e0a63c]">{i + 1}</td>
                      <td className="px-4 py-3">{s.player_name}</td>
                      <td className="px-4 py-3">{clubName(s.club_id)}</td>
                      <td className="px-4 py-3">{t(`lb.mode.${s.mode}`)}</td>
                      <td className="px-4 py-3 text-right font-bold">{s.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

function Nav() {
  const { t } = useI18n();
  return (
    <nav className="flex flex-wrap gap-3 text-sm font-semibold">
      <Link to="/" className="text-[#e0a63c] hover:underline">
        {t("nav.home")}
      </Link>
      <Link to="/torneo" className="text-[#e0a63c] hover:underline">
        {t("nav.tournament")}
      </Link>
    </nav>
  );
}
