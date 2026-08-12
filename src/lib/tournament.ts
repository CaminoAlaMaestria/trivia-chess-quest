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

/**
 * Adaptive bot accuracy: tracks the human player's running accuracy so bots
 * stay slightly challenging without becoming impossible.
 */
export function botAccuracy(playerAccuracy: number): number {
  const target = 0.3 + playerAccuracy * 0.55;
  return Math.min(0.9, Math.max(0.25, target));
}

export function simulateBotScore(questions: number, playerAccuracy: number): number {
  const p = botAccuracy(playerAccuracy);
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
): MatchResult {
  let scoreA = simulateBotScore(questions, playerAccuracy);
  let scoreB = simulateBotScore(questions, playerAccuracy);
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
}

export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return rows
    .slice()
    .sort((x, y) => y.points - x.points || y.correct - x.correct);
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
