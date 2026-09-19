import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { ChessDiagram } from "../components/ChessDiagram";
import { useI18n } from "../lib/i18n";
import { translateQuestions } from "../lib/translate";
import { TIME_OPTIONS, useQuestionTimer } from "../lib/timer";
import {
  loadQuestions,
  pickQuestions,
  pickQuestionsSeeded,
  shuffle,
  type Question,
} from "../lib/questions";
import {
  buildParticipants,
  finalScore,
  pairRound,
  roundRobin,
  simulateBotScore,
  simulateBotMs,
  simulateMatch,
  sortStandings,
  type Format,
  type MatchResult,
  type Participant,
  type StandingRow,
  type Difficulty,
  DIFFICULTIES,
} from "../lib/tournament";
import {
  clientId,
  createRoom,
  joinRoom,
  joinPublicRoom,
  listRoomPlayers,
  listPublicRooms,
  getRoom,
  startRoom,
  submitRoomResult,
  type Room,
  type RoomPlayer,
  type PublicRoom,
} from "../lib/rooms";
import { createClub, listClubs, submitScore, type Club } from "../lib/clubs";
import { listPackQuestions, listPacks, type Pack } from "../lib/packs";

export const Route = createFileRoute("/torneo")({
  head: () => ({
    meta: [
      { title: "Modo torneo — Camino a la Maestría" },
      {
        name: "description",
        content:
          "Torneo de trivial de ajedrez contra bots adaptativos, en eliminatoria o liga, con clasificación online de clubes y escuelas.",
      },
      { property: "og:title", content: "Modo torneo — Camino a la Maestría" },
      {
        property: "og:description",
        content:
          "Juega un torneo de ajedrez por preguntas contra bots que se adaptan a tu nivel y envía tu marca a la clasificación de tu club.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TournamentPage,
});

const Q_PER_MATCH = 5;

type Phase = "setup" | "lobby" | "turn" | "playing" | "roundResult" | "done";

type Opponents = "bots" | "local" | "online";

const HUMAN_QUESTIONS = 10;

interface RoundSummary {
  playerScore: number;
  opponentScore: number;
  opponent: Participant | null;
  others: MatchResult[];
  playerWon: boolean;
}

function TournamentPage() {
  const { t, locale } = useI18n();

  // setup state
  const [playerName, setPlayerName] = useState("");
  const [format, setFormat] = useState<Format>("bracket");
  const [opponents, setOpponents] = useState<Opponents>("bots");
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [localNames, setLocalNames] = useState<string[]>(["", ""]);
  const [room, setRoom] = useState<Room | null>(null);
  const [roomPlayers, setRoomPlayers] = useState<RoomPlayer[]>([]);
  const [isRoomHost, setIsRoomHost] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [isPublicRoom, setIsPublicRoom] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [humanIdx, setHumanIdx] = useState(0);
  const [humanScores, setHumanScores] = useState<number[]>([]);
  const [humanMs, setHumanMs] = useState<number[]>([]);
  const [size, setSize] = useState(4);
  const [online, setOnline] = useState(true);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [clubId, setClubId] = useState("");
  const [newClub, setNewClub] = useState({ name: "", city: "", country: "" });
  const [creatingClub, setCreatingClub] = useState(false);
  const [setupError, setSetupError] = useState("");
  const [packs, setPacks] = useState<Pack[]>([]);
  const [packId, setPackId] = useState("");
  const [limit, setLimit] = useState(0);

  // tournament state
  const [phase, setPhase] = useState<Phase>("setup");
  const [bank, setBank] = useState<Question[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [alive, setAlive] = useState<Participant[]>([]);
  const [schedule, setSchedule] = useState<[Participant, Participant][][]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [totalRounds, setTotalRounds] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [move, setMove] = useState<string | null>(null);
  const [roundCorrect, setRoundCorrect] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [roundMs, setRoundMs] = useState(0);
  const [totalMs, setTotalMs] = useState(0);
  const [qStart, setQStart] = useState(0);
  const [standings, setStandings] = useState<StandingRow[]>([]);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [eliminated, setEliminated] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const playerAccuracy = totalAnswered > 0 ? totalCorrect / totalAnswered : 0.5;

  useEffect(() => {
    listClubs()
      .then(setClubs)
      .catch(() => setClubs([]));
    listPacks()
      .then(setPacks)
      .catch(() => setPacks([]));
  }, []);

  useEffect(() => {
    if (opponents !== "online" || phase !== "setup") return;
    let stop = false;
    const refresh = async () => {
      setLoadingRooms(true);
      try {
        const rooms = await listPublicRooms();
        if (!stop) setPublicRooms(rooms);
      } catch {
        if (!stop) setPublicRooms([]);
      } finally {
        if (!stop) setLoadingRooms(false);
      }
    };
    void refresh();
    const id = setInterval(() => void refresh(), 5000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [opponents, phase]);

  useEffect(() => {
    if (opponents !== "online" || !room) return;
    if (phase !== "lobby" && phase !== "done") return;
    let stop = false;
    const tick = async () => {
      try {
        const [r, ps] = await Promise.all([getRoom(room.id), listRoomPlayers(room.id)]);
        if (stop) return;
        setRoomPlayers(ps);
        if (r) setRoom(r);
        if (phase === "lobby" && r?.status === "playing") {
          const all = packId
            ? ((await listPackQuestions(packId)) as Question[])
            : await loadQuestions();
          const tr = (await translateQuestions(all, locale)) as Question[];
          if (stop) return;
          setBank(tr);
          startHuman(tr);
        }
      } catch {
        /* keep polling */
      }
    };
    void tick();
    const id = setInterval(() => void tick(), 2500);
    return () => {
      stop = true;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opponents, room?.id, phase, packId, locale]);

  useEffect(() => {
    if (phase === "playing") setQStart(Date.now());
  }, [phase, qIndex, humanIdx]);

  const options = useMemo(() => {
    const q = questions[qIndex];
    if (!q) return [];
    return q.opciones.map((text, i) => ({ text, i }));
  }, [questions, qIndex]);

  function participantById(id: string) {
    return participants.find((p) => p.id === id) ?? null;
  }

  async function handleStart() {
    setSetupError("");
    if (!playerName.trim()) {
      setSetupError(t("tour.needName"));
      return;
    }
    if (online && opponents !== "local" && !clubId) {
      setSetupError(t("tour.needClub"));
      return;
    }
    let all: Question[] = [];
    try {
      all = packId
        ? ((await listPackQuestions(packId)) as Question[])
        : await loadQuestions();
      all = (await translateQuestions(all, locale)) as Question[];
    } catch {
      setSetupError(t("lb.error"));
      return;
    }
    if (all.length === 0) {
      setSetupError(t("lb.error"));
      return;
    }
    setBank(all);
    if (opponents !== "bots") {
      if (opponents === "local" && localNames.map((n) => n.trim()).filter(Boolean).length < 2) {
        setSetupError(t("tour.needName"));
        return;
      }
      startHuman(all);
      return;
    }
    const n = format === "liga" ? 4 : size;
    const list = buildParticipants(playerName.trim(), n);
    const rounds =
      format === "bracket" ? Math.log2(n) : n - 1;
    setParticipants(list);
    setAlive(list);
    setSchedule(format === "liga" ? roundRobin(list) : []);
    setTotalRounds(rounds);
    setRoundIndex(0);
    setStandings(list.map((p) => ({ participant: p, points: 0, correct: 0, ms: 0 })));
    setTotalCorrect(0);
    setTotalAnswered(0);
    setTotalMs(0);
    setEliminated(false);
    setSaveState("idle");
    startRound(all, 0);
  }

  function startRound(all: Question[], index: number) {
    setQuestions(pickQuestions(all, Q_PER_MATCH));
    setQIndex(0);
    setPicked(null);
    setRoundCorrect(0);
    setRoundMs(0);
    setRoundIndex(index);
    setPhase("playing");
  }

  const humanNames = opponents === "local" ? localNames.map((n) => n.trim()).filter(Boolean) : [];

  function startHuman(all: Question[]) {
    const qs =
      opponents === "online" && room
        ? pickQuestionsSeeded(all, room.questions, room.seed)
        : pickQuestions(all, HUMAN_QUESTIONS);
    setQuestions(qs);
    setQIndex(0);
    setPicked(null);
    setMove(null);
    setRoundCorrect(0);
    setRoundIndex(0);
    setTotalRounds(1);
    setTotalCorrect(0);
    setTotalAnswered(0);
    setRoundMs(0);
    setTotalMs(0);
    setHumanIdx(0);
    setHumanScores([]);
    setHumanMs([]);
    setSaveState("idle");
    setPhase(opponents === "local" ? "turn" : "playing");
  }

  function finishHumanTurn() {
    const scores = [...humanScores, roundCorrect];
    setHumanScores(scores);
    setHumanMs([...humanMs, roundMs]);
    if (opponents === "local" && humanIdx + 1 < humanNames.length) {
      setHumanIdx(humanIdx + 1);
      setQIndex(0);
      setPicked(null);
      setMove(null);
      setRoundCorrect(0);
      setRoundMs(0);
      setPhase("turn");
      return;
    }
    if (opponents === "online" && room) {
      submitRoomResult({
        roomId: room.id,
        points: roundCorrect * 10,
        correct: roundCorrect,
        msTotal: roundMs,
      }).catch(
        () => setSetupError(t("tour.roomError")),
      );
    }
    setPhase("done");
  }

  function beginTurn() {
    setQIndex(0);
    setPicked(null);
    setMove(null);
    setRoundCorrect(0);
    setRoundMs(0);
    setPhase("playing");
  }

  async function handleCreateRoom() {
    setSetupError("");
    if (!playerName.trim()) return setSetupError(t("tour.needName"));
    try {
      const res = await createRoom({
        hostName: playerName.trim(),
        format,
        packId: packId || null,
        timeLimit: limit,
        difficulty,
        questions: HUMAN_QUESTIONS,
        lang: locale,
        clubId: clubId || null,
        isPublic: isPublicRoom,
      });
      setRoom(res.room);
      setRoomPlayers([res.player]);
      setIsRoomHost(true);
      setPhase("lobby");
    } catch {
      setSetupError(t("tour.roomError"));
    }
  }

  async function handleJoinRoom() {
    setSetupError("");
    if (!playerName.trim()) return setSetupError(t("tour.needName"));
    try {
      const res = await joinRoom(joinCode, playerName.trim());
      setRoom(res.room);
      setIsRoomHost(false);
      setLimit(res.room.time_limit);
      setPackId(res.room.pack_id ?? "");
      setPhase("lobby");
    } catch {
      setSetupError(t("tour.roomError"));
    }
  }

  async function handleJoinPublicRoom(roomId: string) {
    setSetupError("");
    if (!playerName.trim()) return setSetupError(t("tour.needName"));
    try {
      const res = await joinPublicRoom(roomId, playerName.trim());
      setRoom(res.room);
      setRoomPlayers([res.player]);
      setIsRoomHost(false);
      setLimit(res.room.time_limit);
      setPackId(res.room.pack_id ?? "");
      setPhase("lobby");
    } catch {
      setSetupError(t("tour.roomError"));
    }
  }

  async function handleStartRoom() {
    if (!room) return;
    try {
      await startRoom(room.id);
    } catch {
      setSetupError(t("tour.roomError"));
    }
  }

  function currentPairs(index: number): [Participant, Participant][] {
    if (format === "liga") return schedule[index] ?? [];
    return pairRound(alive);
  }

  function answer(optionIndex: number, forceWrong = false) {
    if (picked !== null) return;
    const q = questions[qIndex];
    if (!q) return;
    setPicked(optionIndex);
    const spent = qStart ? Math.max(0, Date.now() - qStart) : 0;
    setRoundMs((m) => m + spent);
    setTotalMs((m) => m + spent);
    const ok = !forceWrong && optionIndex === q.correcta;
    if (ok) setRoundCorrect((c) => c + 1);
    setTotalCorrect((c) => c + (ok ? 1 : 0));
    setTotalAnswered((c) => c + 1);
  }

  function answerMove(played: string, ok: boolean) {
    const q = questions[qIndex];
    if (!q || picked !== null) return;
    setMove(played);
    answer(ok ? q.correcta : -2, !ok);
  }

  function nextQuestion() {
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      setPicked(null);
      setMove(null);
      return;
    }
    if (opponents !== "bots") {
      finishHumanTurn();
      return;
    }
    finishRound();
  }

  function finishRound() {
    const pairs = currentPairs(roundIndex);
    const myPair = pairs.find(([a, b]) => a.id === "player" || b.id === "player");
    const opponent = myPair
      ? myPair[0].id === "player"
        ? myPair[1]
        : myPair[0]
      : null;

    let oppScore = 0;
    let playerWon = false;
    if (opponent) {
      oppScore = simulateBotScore(Q_PER_MATCH, playerAccuracy, difficulty);
      if (format === "bracket") {
        while (oppScore === roundCorrect) {
          oppScore = simulateBotScore(Q_PER_MATCH, playerAccuracy, difficulty);
          if (oppScore === roundCorrect && Math.random() < 0.5) oppScore = Math.max(0, oppScore - 1);
        }
      }
      playerWon = roundCorrect > oppScore;
    }

    const others = pairs
      .filter(([a, b]) => a.id !== "player" && b.id !== "player")
      .map(([a, b]) => simulateMatch(a, b, Q_PER_MATCH, playerAccuracy, difficulty));

    // update standings
    const next = standings.map((row) => ({ ...row }));
    const bump = (id: string, points: number, correct: number, ms: number) => {
      const row = next.find((r) => r.participant.id === id);
      if (row) {
        row.points += points;
        row.correct += correct;
        row.ms += ms;
      }
    };
    if (opponent) {
      const drew = roundCorrect === oppScore;
      bump("player", drew ? 1 : playerWon ? 3 : 0, roundCorrect, roundMs);
      bump(opponent.id, drew ? 1 : playerWon ? 0 : 3, oppScore, simulateBotMs(Q_PER_MATCH, difficulty));
    }
    for (const m of others) {
      const drew = m.scoreA === m.scoreB;
      bump(m.a.id, drew ? 1 : m.winnerId === m.a.id ? 3 : 0, m.scoreA, simulateBotMs(Q_PER_MATCH, difficulty));
      bump(m.b.id, drew ? 1 : m.winnerId === m.b.id ? 3 : 0, m.scoreB, simulateBotMs(Q_PER_MATCH, difficulty));
    }
    setStandings(next);

    if (format === "bracket") {
      const winners: Participant[] = [];
      if (opponent) winners.push(playerWon ? participantById("player")! : opponent);
      for (const m of others) {
        const w = m.winnerId === m.a.id ? m.a : m.b;
        winners.push(w);
      }
      setAlive(winners);
      if (opponent && !playerWon) setEliminated(true);
    }

    setSummary({
      playerScore: roundCorrect,
      opponentScore: oppScore,
      opponent,
      others,
      playerWon,
    });
    setPhase("roundResult");
  }

  function continueAfterRound() {
    const isLast = roundIndex + 1 >= totalRounds;
    if (format === "bracket" && (eliminated || alive.length <= 1)) {
      resolveRemaining();
      return;
    }
    if (isLast) {
      setPhase("done");
      return;
    }
    startRound(bank, roundIndex + 1);
  }

  function resolveRemaining() {
    // Auto-play the rest of the knockout with bots only.
    let remaining = alive;
    const next = standings.map((row) => ({ ...row }));
    while (remaining.length > 1) {
      const winners: Participant[] = [];
      for (const [a, b] of pairRound(remaining)) {
        const m = simulateMatch(a, b, Q_PER_MATCH, playerAccuracy, difficulty);
        const w = m.winnerId === m.a.id ? m.a : m.b;
        const rowA = next.find((r) => r.participant.id === m.a.id);
        const rowB = next.find((r) => r.participant.id === m.b.id);
        if (rowA) {
          rowA.points += m.winnerId === m.a.id ? 3 : 0;
          rowA.correct += m.scoreA;
          rowA.ms += simulateBotMs(Q_PER_MATCH, difficulty);
        }
        if (rowB) {
          rowB.points += m.winnerId === m.b.id ? 3 : 0;
          rowB.correct += m.scoreB;
          rowB.ms += simulateBotMs(Q_PER_MATCH, difficulty);
        }
        winners.push(w);
      }
      remaining = winners;
    }
    setAlive(remaining);
    setStandings(next);
    setPhase("done");
  }

  const finalTable = sortStandings(standings);
  const placement = finalTable.findIndex((r) => r.participant.id === "player") + 1;
  const score = finalScore(totalCorrect, placement || finalTable.length, finalTable.length);
  const champion = finalTable[0]?.participant.name ?? "—";

  useEffect(() => {
    if (phase !== "done" || !online || saveState !== "idle" || !clubId) return;
    if (opponents === "local") return;
    setSaveState("saving");
    submitScore({
      clubId,
      playerName: playerName.trim(),
      points: score,
      mode: format === "bracket" ? "torneo_bracket" : "torneo_liga",
      lang: locale,
    })
      .then(() => setSaveState("saved"))
      .catch(() => setSaveState("error"));
  }, [phase, online, saveState, clubId, playerName, score, format, locale]);

  async function handleCreateClub() {
    if (!newClub.name.trim()) return;
    setCreatingClub(true);
    try {
      const club = await createClub(newClub);
      setClubs((prev) => shuffle([...prev, club]).sort((a, b) => a.name.localeCompare(b.name)));
      setClubId(club.id);
      setNewClub({ name: "", city: "", country: "" });
    } catch {
      setSetupError(t("tour.saveError"));
    } finally {
      setCreatingClub(false);
    }
  }

  function reset() {
    setRoom(null);
    setRoomPlayers([]);
    setPhase("setup");
    setSummary(null);
    setSaveState("idle");
  }

  const q = questions[qIndex];
  const boardMode = Boolean(q?.fen && q?.solucion);

  const left = useQuestionTimer(
    limit,
    `${roundIndex}-${qIndex}`,
    phase === "playing" && !!q && picked === null,
    () => answer(-1, true),
  );

  return (
    <main className="min-h-screen bg-[#071b1d] text-[#f4ead8]">
      <section className="mx-auto max-w-3xl px-5 py-10">
        <nav className="flex flex-wrap gap-3 text-sm font-semibold">
          <Link to="/" className="text-[#e0a63c] hover:underline">
            {t("nav.home")}
          </Link>
          <Link to="/clasificacion" className="text-[#e0a63c] hover:underline">
            {t("nav.leaderboard")}
          </Link>
          <Link to="/packs" className="text-[#e0a63c] hover:underline">
            {t("nav.packs")}
          </Link>
        </nav>

        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("tour.title")}</h1>
        <p className="mt-2 text-[#f4ead8]/75">{t("tour.desc")}</p>

        {phase === "setup" && (
          <div className="mt-6 space-y-5 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
            <Field label={t("tour.player")}>
              <input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={t("tour.playerPh")}
                className="w-full rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2"
              />
            </Field>

            <Field label={t("tour.opponents")}>
              <div className="flex flex-wrap gap-2">
                <Toggle active={opponents === "bots"} onClick={() => setOpponents("bots")}>
                  {t("tour.vsBots")}
                </Toggle>
                <Toggle active={opponents === "local"} onClick={() => setOpponents("local")}>
                  {t("tour.vsLocal")}
                </Toggle>
                <Toggle active={opponents === "online"} onClick={() => setOpponents("online")}>
                  {t("tour.vsOnline")}
                </Toggle>
              </div>
            </Field>

            {opponents === "bots" && (
              <Field label={t("tour.difficulty")}>
                <div className="flex flex-wrap gap-2">
                  {DIFFICULTIES.map((d) => (
                    <Toggle key={d} active={difficulty === d} onClick={() => setDifficulty(d)}>
                      {t(`diff.${d}`)}
                    </Toggle>
                  ))}
                </div>
              </Field>
            )}

            {opponents === "local" && (
              <Field label={t("tour.players")}>
                <div className="grid gap-2 sm:grid-cols-2">
                  {localNames.map((n, i) => (
                    <input
                      key={i}
                      value={n}
                      onChange={(e) =>
                        setLocalNames((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))
                      }
                      placeholder={t("tour.playerName", { n: String(i + 1) })}
                      className="rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2"
                    />
                  ))}
                </div>
                {localNames.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setLocalNames((prev) => [...prev, ""])}
                    className="mt-2 rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-3 py-1.5 text-sm font-semibold"
                  >
                    +
                  </button>
                )}
              </Field>
            )}

            {opponents === "bots" && (
            <Field label={t("tour.format")}>
              <div className="flex flex-wrap gap-2">
                <Toggle active={format === "bracket"} onClick={() => setFormat("bracket")}>
                  {t("tour.bracket")}
                </Toggle>
                <Toggle active={format === "liga"} onClick={() => setFormat("liga")}>
                  {t("tour.liga")}
                </Toggle>
              </div>
            </Field>
            )}

            {opponents === "bots" && format === "bracket" && (
              <Field label={t("tour.size")}>
                <div className="flex gap-2">
                  {[4, 8].map((n) => (
                    <Toggle key={n} active={size === n} onClick={() => setSize(n)}>
                      {n}
                    </Toggle>
                  ))}
                </div>
              </Field>
            )}

            <Field label={t("tour.pack")}>
              <select
                value={packId}
                onChange={(e) => setPackId(e.target.value)}
                className="w-full rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2"
              >
                <option value="">{t("tour.defaultBank")}</option>
                {packs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t("time.label")}>
              <div className="flex flex-wrap gap-2">
                {TIME_OPTIONS.map((s2) => (
                  <Toggle key={s2} active={limit === s2} onClick={() => setLimit(s2)}>
                    {s2 === 0 ? t("time.none") : t("time.seconds", { n: String(s2) })}
                  </Toggle>
                ))}
              </div>
            </Field>

            <Field label={t("tour.mode")}>
              <div className="flex flex-wrap gap-2">
                <Toggle active={online} onClick={() => setOnline(true)}>
                  {t("tour.online")}
                </Toggle>
                <Toggle active={!online} onClick={() => setOnline(false)}>
                  {t("tour.offline")}
                </Toggle>
              </div>
            </Field>

            {online && (
              <Field label={t("tour.club")}>
                <select
                  value={clubId}
                  onChange={(e) => setClubId(e.target.value)}
                  className="w-full rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2"
                >
                  <option value="">{t("tour.selectClub")}</option>
                  {clubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.city ? ` — ${c.city}` : ""}
                    </option>
                  ))}
                </select>

                <div className="mt-3 rounded-xl border border-[#f4ead8]/15 p-3">
                  <p className="text-xs uppercase tracking-wide text-[#e0a63c]">
                    {t("tour.newClub")}
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    <input
                      value={newClub.name}
                      onChange={(e) => setNewClub({ ...newClub, name: e.target.value })}
                      placeholder={t("tour.clubName")}
                      className="rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2"
                    />
                    <input
                      value={newClub.city}
                      onChange={(e) => setNewClub({ ...newClub, city: e.target.value })}
                      placeholder={t("tour.clubCity")}
                      className="rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2"
                    />
                    <input
                      value={newClub.country}
                      onChange={(e) => setNewClub({ ...newClub, country: e.target.value })}
                      placeholder={t("tour.clubCountry")}
                      className="rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2"
                    />
                  </div>
                  <button
                    onClick={handleCreateClub}
                    disabled={creatingClub || !newClub.name.trim()}
                    className="mt-2 rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-3 py-1.5 text-sm font-semibold disabled:opacity-50"
                  >
                    {t("tour.createClub")}
                  </button>
                </div>
              </Field>
            )}

            {setupError && <p className="text-sm text-red-300">{setupError}</p>}

            {opponents === "online" ? (
              <div className="space-y-3">
                <Field label={t("tour.roomAccess")}>
                  <div className="flex flex-wrap gap-2">
                    <Toggle active={!isPublicRoom} onClick={() => setIsPublicRoom(false)}>
                      {t("tour.inviteRoom")}
                    </Toggle>
                    <Toggle active={isPublicRoom} onClick={() => setIsPublicRoom(true)}>
                      {t("tour.publicRoom")}
                    </Toggle>
                  </div>
                </Field>
                <button
                  onClick={handleCreateRoom}
                  className="rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
                >
                  {t("tour.createRoom")}
                </button>
                <div className="border-t border-[#f4ead8]/15 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#e0a63c]">
                    {t("tour.publicRooms")}
                  </p>
                  {loadingRooms && publicRooms.length === 0 ? (
                    <p className="mt-2 text-sm text-[#f4ead8]/65">{t("pack.loading")}</p>
                  ) : publicRooms.length === 0 ? (
                    <p className="mt-2 text-sm text-[#f4ead8]/65">{t("tour.noPublicRooms")}</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {publicRooms.map((availableRoom) => (
                        <li
                          key={availableRoom.id}
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-[#f4ead8]/20 bg-[#0d2c2f] p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {t("tour.hostedBy", { name: availableRoom.host_name })}
                            </p>
                            <p className="text-xs text-[#f4ead8]/65">
                              {t("tour.roomPlayers", { n: String(availableRoom.player_count) })}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleJoinPublicRoom(availableRoom.id)}
                            className="shrink-0 rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-3 py-2 text-sm font-semibold"
                          >
                            {t("tour.joinPublic")}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <Field label={t("tour.roomCode")}>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder={t("tour.codePh")}
                      className="w-32 rounded-lg border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-2 uppercase"
                    />
                    <button
                      onClick={handleJoinRoom}
                      disabled={joinCode.trim().length < 4}
                      className="rounded-lg border border-[#f4ead8]/30 bg-[#1d4b50] px-4 py-2 font-semibold disabled:opacity-50"
                    >
                      {t("tour.joinRoom")}
                    </button>
                  </div>
                </Field>
              </div>
            ) : (
              <button
                onClick={handleStart}
                className="rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
              >
                {t("tour.start")}
              </button>
            )}
          </div>
        )}

        {phase === "lobby" && room && (
          <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
            <h2 className="text-xl font-bold">{t("tour.lobby", { code: room.code })}</h2>
            <p className="mt-1 text-xs font-bold uppercase tracking-wide text-[#e0a63c]">
              {t(room.is_public ? "tour.publicBadge" : "tour.inviteBadge")}
            </p>
            <p className="mt-1 text-sm text-[#f4ead8]/70">
              {t(room.is_public ? "tour.publicShare" : "tour.share")}
            </p>
            <ul className="mt-4 space-y-1 text-sm">
              {roomPlayers.map((p) => (
                <li key={p.id}>• {p.name}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-[#f4ead8]/70">{t("tour.waiting")}</p>
            {isRoomHost && (
              <button
                onClick={handleStartRoom}
                className="mt-4 rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
              >
                {t("tour.startNow")}
              </button>
            )}
            {setupError && <p className="mt-3 text-sm text-red-300">{setupError}</p>}
          </div>
        )}

        {phase === "turn" && (
          <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
            <h2 className="text-xl font-bold">
              {t("tour.turnOf", { name: humanNames[humanIdx] ?? "" })}
            </h2>
            <button
              onClick={beginTurn}
              className="mt-4 rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
            >
              {t("tour.startTurn")}
            </button>
          </div>
        )}

        {phase === "playing" && q && (
          <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs uppercase tracking-wide text-[#e0a63c]">
                {opponents === "local"
                  ? `${t("tour.turnOf", { name: humanNames[humanIdx] ?? "" })} · `
                  : ""}
                {opponents === "bots"
                  ? t("tour.round", { n: String(roundIndex + 1), total: String(totalRounds) }) + " · "
                  : ""}
                {t("tour.question", {
                  n: String(qIndex + 1),
                  total: String(questions.length),
                })}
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
                  result={picked === null ? null : picked === q.correcta ? "correct" : "wrong"}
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
              {options.map((o) => {
                const isCorrect = o.i === q.correcta;
                const chosen = picked === o.i;
                const state =
                  picked === null
                    ? "border-[#f4ead8]/25 bg-[#0d2c2f]"
                    : isCorrect
                      ? "border-emerald-400/60 bg-emerald-900/40"
                      : chosen
                        ? "border-red-400/60 bg-red-900/40"
                        : "border-[#f4ead8]/15 bg-[#0d2c2f]/50 opacity-70";
                return (
                  <button
                    key={o.i}
                    onClick={() => answer(o.i)}
                    className={`rounded-lg border px-3 py-2 text-left ${state}`}
                  >
                    {o.text}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-sm">
                  {picked === q.correcta
                    ? t("tour.correct")
                    : boardMode
                      ? t("board.solution", { m: q.solucion ?? "" })
                      : picked === -1
                        ? t("time.out")
                        : t("tour.wrong", { a: q.opciones[q.correcta] ?? "" })}
                </p>
                <button
                  onClick={nextQuestion}
                  className="rounded-lg bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-4 py-2 font-bold text-[#25150a]"
                >
                  {t("tour.next")}
                </button>
              </div>
            )}
            <p className="mt-4 text-xs text-[#f4ead8]/55">
              {t("tour.botLevel", { n: String(Math.round(playerAccuracy * 100)) })}
            </p>
          </div>
        )}

        {phase === "roundResult" && summary && (
          <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
            <h2 className="text-xl font-bold">{t("tour.roundResult")}</h2>
            {summary.opponent && (
              <>
                <p className="mt-2">
                  {t("tour.yourMatch", {
                    a: playerName,
                    b: summary.opponent.name,
                  })}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#e0a63c]">
                  {summary.playerScore} — {summary.opponentScore}
                </p>
                <p className="mt-1 font-semibold">
                  {summary.playerWon ? t("tour.youWin") : t("tour.youLose")}
                </p>
              </>
            )}
            {summary.others.length > 0 && (
              <>
                <p className="mt-4 text-xs uppercase tracking-wide text-[#e0a63c]">
                  {t("tour.otherResults")}
                </p>
                <ul className="mt-1 space-y-1 text-sm">
                  {summary.others.map((m, i) => (
                    <li key={i}>
                      {m.a.name} {m.scoreA} — {m.scoreB} {m.b.name}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {format === "bracket" && eliminated && (
              <p className="mt-3 text-sm text-[#f4ead8]/75">{t("tour.eliminated")}</p>
            )}
            <button
              onClick={continueAfterRound}
              className="mt-5 rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
            >
              {t("tour.next")}
            </button>
          </div>
        )}

        {phase === "done" && opponents !== "bots" && (
          <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
            <h2 className="text-xl font-bold">{t("tour.finished")}</h2>
            {opponents === "local" ? (
              <ul className="mt-4 space-y-1 text-sm">
                {humanNames
                  .map((n, i) => ({ n, c: humanScores[i] ?? 0, ms: humanMs[i] ?? 0 }))
                  .sort((a, b) => b.c - a.c || a.ms - b.ms)
                  .map((r, i) => (
                    <li key={r.n} className={i === 0 ? "font-bold text-[#e0a63c]" : ""}>
                      {i + 1}. {r.n} — {r.c * 10} {t("tour.pts")} · {r.c} ·{" "}
                      {(r.ms / 1000).toFixed(1)}s
                    </li>
                  ))}
              </ul>
            ) : (
              <>
                <p className="mt-2 text-xs uppercase tracking-wide text-[#e0a63c]">
                  {t("tour.liveResults")}
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {[...roomPlayers]
                    .sort(
                      (a, b) =>
                        b.points - a.points ||
                        b.correct - a.correct ||
                        (a.ms_total || 0) - (b.ms_total || 0),
                    )
                    .map((p, i) => (
                      <li
                        key={p.id}
                        className={p.client_id === clientId() ? "font-bold text-[#e0a63c]" : ""}
                      >
                        {i + 1}. {p.name} —{" "}
                        {p.finished
                          ? `${p.points} ${t("tour.pts")} · ${p.correct} · ${((p.ms_total || 0) / 1000).toFixed(1)}s`
                          : t("tour.pending")}
                      </li>
                    ))}
                </ul>
              </>
            )}
            <button
              onClick={reset}
              className="mt-5 rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
            >
              {t("tour.playAgain")}
            </button>
          </div>
        )}

        {phase === "done" && opponents === "bots" && (
          <div className="mt-6 rounded-2xl border border-[#f4ead8]/20 bg-black/30 p-5">
            <h2 className="text-xl font-bold">{t("tour.finished")}</h2>
            <p className="mt-1 text-[#e0a63c] font-semibold">
              {t("tour.champion", { name: champion })}
            </p>
            <p className="mt-3 text-lg font-extrabold">
              {t("tour.yourScore", { n: String(score) })}
            </p>
            <p className="text-sm">
              {t("tour.correctAnswers", {
                n: String(totalCorrect),
                total: String(totalAnswered),
              })}
            </p>
            <p className="text-sm">
              {t("tour.placement", {
                n: String(placement || finalTable.length),
                total: String(finalTable.length),
              })}
            </p>

            <div className="mt-5">
              <p className="text-xs uppercase tracking-wide text-[#e0a63c]">
                {t("tour.standings")}
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {finalTable.map((row, i) => (
                  <li
                    key={row.participant.id}
                    className={row.participant.id === "player" ? "font-bold text-[#e0a63c]" : ""}
                  >
                    {i + 1}. {row.participant.name} — {row.points} {t("tour.pts")} ·{" "}
                    {row.correct} · {(row.ms / 1000).toFixed(1)}s
                  </li>
                ))}
              </ul>
            </div>

            {online && (
              <p className="mt-4 text-sm">
                {saveState === "saving" && t("tour.saving")}
                {saveState === "saved" &&
                  t("tour.saved", {
                    club: clubs.find((c) => c.id === clubId)?.name ?? "",
                  })}
                {saveState === "error" && (
                  <span className="text-red-300">{t("tour.saveError")}</span>
                )}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={reset}
                className="rounded-xl bg-gradient-to-b from-[#e0a63c] to-[#b9782a] px-5 py-3 font-bold text-[#25150a]"
              >
                {t("tour.playAgain")}
              </button>
              <Link
                to="/clasificacion"
                className="rounded-xl border border-[#f4ead8]/30 bg-[#1d4b50] px-5 py-3 font-bold"
              >
                {t("nav.leaderboard")}
              </Link>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="block">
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
