import { shuffle } from "./questions";

export type Format = "bracket" | "liga";

export interface Participant {
  id: string;
  name: string;
  isBot: boolean;
}

export interface MatchResult {
  a: Participant;
  b: Participant;
  scoreA: number;
  scoreB: number;
  winnerId: string | null;
}

export const BOT_NAMES = [
  "Bot Capablanca",
  "Bot Tal",
  "Bot Polgar",
  "Bot Carlsen",
  "Bot Alekhine",
  "Bot Kasparov",
  "Bot Anand",
];

export function buildParticipants(playerName: string, size: number): Participant[] {
  const bots = shuffle(BOT_NAMES)
    .slice(0, size - 1)
    .map((name, i) => ({ id: `bot-${i}`, name, isBot: true }));
  return shuffle([{ id: "player", name: playerName, isBot: false }, ...bots]);
}

export type Difficulty = "facil" | "normal" | "dificil";

export const DIFFICULTIES: Difficulty[] = ["facil", "normal", "dificil"];

const DIFF_TUNING: Record<Difficulty, { offset: number; min: number; max: number }> = {
  facil: { offset: -0.18, min: 0.15, max: 0.6 },
  normal: { offset: 0, min: 0.25, max: 0.9 },
  dificil: { offset: 0.18, min: 0.45, max: 0.97 },
};

/**
 * Adaptive bot accuracy: tracks the human player's running accuracy so bots
 * stay challenging, then shifts the curve with the chosen difficulty.
 */
export function botAccuracy(playerAccuracy: number, difficulty: Difficulty = "normal"): number {
  const tune = DIFF_TUNING[difficulty] ?? DIFF_TUNING.normal;
  const target = 0.3 + playerAccuracy * 0.55 + tune.offset;
  return Math.min(tune.max, Math.max(tune.min, target));
}

export function simulateBotScore(
  questions: number,
  playerAccuracy: number,
  difficulty: Difficulty = "normal",
): number {
  const p = botAccuracy(playerAccuracy, difficulty);
  let score = 0;
  for (let i = 0; i < questions; i++) {
    if (Math.random() < p) score++;
  }
  return score;
}

export function simulateMatch(
  a: Participant,
  b: Participant,
  questions: number,
  playerAccuracy: number,
  difficulty: Difficulty = "normal",
): MatchResult {
  let scoreA = simulateBotScore(questions, playerAccuracy, difficulty);
  let scoreB = simulateBotScore(questions, playerAccuracy, difficulty);
  while (scoreA === scoreB) {
    if (Math.random() < 0.5) scoreA++;
    else scoreB++;
  }
  return { a, b, scoreA, scoreB, winnerId: scoreA > scoreB ? a.id : b.id };
}

export function pairRound(participants: Participant[]): [Participant, Participant][] {
  const pairs: [Participant, Participant][] = [];
  for (let i = 0; i < participants.length; i += 2) {
    const a = participants[i];
    const b = participants[i + 1];
    if (a && b) pairs.push([a, b]);
  }
  return pairs;
}

export interface StandingRow {
  participant: Participant;
  points: number;
  correct: number;
  /** Total answering time in ms; lower wins ties. */
  ms: number;
}

/** Points, then correct answers, then fastest total answering time. */
export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return rows
    .slice()
    .sort(
      (x, y) =>
        y.points - x.points || y.correct - x.correct || (x.ms || 0) - (y.ms || 0),
    );
}

/** Plausible answering time for a simulated bot round, in ms. */
export function simulateBotMs(questions: number, difficulty: Difficulty = "normal"): number {
  const base = difficulty === "dificil" ? 4200 : difficulty === "facil" ? 8200 : 6200;
  let total = 0;
  for (let i = 0; i < questions; i++) total += base * (0.6 + Math.random() * 0.8);
  return Math.round(total);
}

export function finalScore(correct: number, placement: number, total: number): number {
  const placementBonus = Math.max(0, total - placement) * 25;
  return correct * 10 + placementBonus;
}

/** Circle-method round robin schedule. */
export function roundRobin(list: Participant[]): [Participant, Participant][][] {
  const players = list.slice();
  if (players.length % 2 !== 0) return [];
  const n = players.length;
  const rounds: [Participant, Participant][][] = [];
  const fixed = players[0]!;
  let rest = players.slice(1);
  for (let r = 0; r < n - 1; r++) {
    const round: [Participant, Participant][] = [[fixed, rest[0]!]];
    for (let i = 1; i < rest.length - i + 1; i++) {
      const a = rest[i];
      const b = rest[rest.length - i];
      if (a && b && a.id !== b.id) round.push([a, b]);
    }
    rounds.push(round);
    rest = [rest[rest.length - 1]!, ...rest.slice(0, rest.length - 1)];
  }
  return rounds;
}
