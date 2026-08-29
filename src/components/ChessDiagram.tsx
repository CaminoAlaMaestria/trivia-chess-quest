import { useEffect, useMemo, useState } from "react";

const GLYPHS: Record<string, string> = {
  K: "\u265A",
  Q: "\u265B",
  R: "\u265C",
  B: "\u265D",
  N: "\u265E",
  P: "\u265F",
  k: "\u265A",
  q: "\u265B",
  r: "\u265C",
  b: "\u265D",
  n: "\u265E",
  p: "\u265F",
};


const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

export function parseFen(fen: string): (string | null)[] {
  const board: (string | null)[] = Array(64).fill(null);
  const rows = fen.trim().split(/\s+/)[0]?.split("/") ?? [];
  rows.slice(0, 8).forEach((row, r) => {
    let file = 0;
    for (const ch of row) {
      if (/[1-8]/.test(ch)) {
        file += Number(ch);
      } else if (GLYPHS[ch]) {
        if (file < 8) board[r * 8 + file] = ch;
        file += 1;
      }
    }
  });
  return board;
}

export function squareName(index: number): string {
  return `${FILES[index % 8]}${8 - Math.floor(index / 8)}`;
}

export function isValidFen(fen: string): boolean {
  return /^([1-8prnbqkPRNBQK]+\/){7}[1-8prnbqkPRNBQK]+(\s|$)/.test(fen.trim());
}

interface Props {
  fen: string;
  /** Expected move in coordinate form, e.g. "e2e4". Enables interactive mode. */
  solution?: string | null;
  disabled?: boolean;
  onMove?: (move: string, correct: boolean) => void;
  result?: "correct" | "wrong" | null;
  label?: string;
}

export function ChessDiagram({
  fen,
  solution,
  disabled,
  onMove,
  result,
  label,
}: Props) {
  const [from, setFrom] = useState<number | null>(null);
  const [moved, setMoved] = useState<{ from: number; to: number } | null>(null);

  useEffect(() => {
    setFrom(null);
    setMoved(null);
  }, [fen]);

  const base = useMemo(() => parseFen(fen), [fen]);
  const board = useMemo(() => {
    if (!moved) return base;
    const next = base.slice();
    next[moved.to] = next[moved.from] ?? null;
    next[moved.from] = null;
    return next;
  }, [base, moved]);

  const interactive = Boolean(solution && onMove && !disabled);

  function click(index: number) {
    if (!interactive) return;
    if (from === null) {
      if (!board[index]) return;
      setFrom(index);
      return;
    }
    if (from === index) {
      setFrom(null);
      return;
    }
    const move = `${squareName(from)}${squareName(index)}`;
    setMoved({ from, to: index });
    setFrom(null);
    onMove?.(move, move === (solution ?? "").trim().toLowerCase().replace(/[^a-h1-8]/g, ""));
  }

  return (
    <div className="inline-block">
      <div
        role="group"
        aria-label={label ?? "Diagrama de ajedrez"}
        className={`grid aspect-square w-full max-w-xs grid-cols-8 overflow-hidden rounded-lg border-2 ${
          result === "correct"
            ? "border-emerald-400"
            : result === "wrong"
              ? "border-red-400"
              : "border-[#f4ead8]/30"
        }`}
      >
        {board.map((piece, index) => {
          const dark = (Math.floor(index / 8) + index) % 2 === 1;
          const selected = from === index;
          return (
            <button
              key={index}
              type="button"
              onClick={() => click(index)}
              disabled={!interactive}
              aria-label={squareName(index)}
              className={`flex aspect-square items-center justify-center text-[clamp(14px,4.5vw,30px)] leading-none ${
                dark ? "bg-[#1d4b50]" : "bg-[#dfd3b6]"
              } ${selected ? "ring-2 ring-inset ring-[#e0a63c]" : ""} ${
                interactive ? "cursor-pointer" : "cursor-default"
              }`}
            >
              <span
                className={
                  piece && piece === piece.toUpperCase()
                    ? "text-[#fdfaf3] [text-shadow:0_0_2px_#000,0_0_1px_#000]"
                    : "text-[#141414]"
                }
              >

                {piece ? GLYPHS[piece] : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ChessDiagram;
