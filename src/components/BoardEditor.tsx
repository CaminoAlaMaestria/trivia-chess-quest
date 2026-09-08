import { useMemo, useState } from "react";

import { parseFen, squareName } from "./ChessDiagram";

const GLYPHS: Record<string, string> = {
  K: "\u2654\uFE0E",
  Q: "\u2655\uFE0E",
  R: "\u2656\uFE0E",
  B: "\u2657\uFE0E",
  N: "\u2658\uFE0E",
  P: "\u2659\uFE0E",
  k: "\u265A\uFE0E",
  q: "\u265B\uFE0E",
  r: "\u265C\uFE0E",
  b: "\u265D\uFE0E",
  n: "\u265E\uFE0E",
  p: "\u265F\uFE0E",
};

const WHITE = ["K", "Q", "R", "B", "N", "P"];
const BLACK = ["k", "q", "r", "b", "n", "p"];

export function boardToFen(board: (string | null)[], suffix: string): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r += 1) {
    let row = "";
    let empty = 0;
    for (let f = 0; f < 8; f += 1) {
      const piece = board[r * 8 + f];
      if (piece) {
        if (empty) {
          row += String(empty);
          empty = 0;
        }
        row += piece;
      } else {
        empty += 1;
      }
    }
    if (empty) row += String(empty);
    rows.push(row);
  }
  return `${rows.join("/")} ${suffix}`.trim();
}

interface Props {
  fen: string;
  onChange: (fen: string) => void;
  label?: string;
  clearLabel?: string;
  eraseLabel?: string;
  turnLabel?: string;
  whiteLabel?: string;
  blackLabel?: string;
}

export function BoardEditor({
  fen,
  onChange,
  label,
  clearLabel = "Vaciar tablero",
  eraseLabel = "Borrar",
  turnLabel = "Mueven",
  whiteLabel = "Blancas",
  blackLabel = "Negras",
}: Props) {
  const [brush, setBrush] = useState<string | null>("P");

  const board = useMemo(() => parseFen(fen || "8/8/8/8/8/8/8/8"), [fen]);
  const parts = (fen || "").trim().split(/\s+/);
  const turn = parts[1] === "b" ? "b" : "w";
  const suffix = `${turn} - - 0 1`;

  function emit(next: (string | null)[], side = turn) {
    onChange(boardToFen(next, `${side} - - 0 1`));
  }

  function click(index: number) {
    const next = board.slice();
    next[index] = brush && next[index] !== brush ? brush : null;
    emit(next);
  }

  return (
    <div className="rounded-xl border border-[#f4ead8]/20 bg-black/20 p-3">
      {label && <p className="text-xs uppercase tracking-wide text-[#e0a63c]">{label}</p>}
      <div className="mt-2 flex flex-wrap gap-1">
        {[...WHITE, ...BLACK].map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setBrush(p)}
            aria-label={p}
            className={`flex h-9 w-9 items-center justify-center rounded-md border text-xl leading-none ${
              brush === p ? "border-[#e0a63c] bg-[#e0a63c]/20" : "border-[#f4ead8]/25 bg-[#0d2c2f]"
            } ${p === p.toUpperCase() ? "text-[#fdfaf3] [text-shadow:0_0_2px_#000]" : "text-[#141414] bg-[#dfd3b6]"}`}
          >
            {GLYPHS[p]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setBrush(null)}
          className={`rounded-md border px-3 text-sm font-semibold ${
            brush === null ? "border-[#e0a63c] bg-[#e0a63c]/20" : "border-[#f4ead8]/25 bg-[#0d2c2f]"
          }`}
        >
          {eraseLabel}
        </button>
      </div>

      <div className="mt-3 grid aspect-square w-full max-w-xs grid-cols-8 overflow-hidden rounded-lg border-2 border-[#f4ead8]/30">
        {board.map((piece, index) => {
          const dark = (Math.floor(index / 8) + index) % 2 === 1;
          return (
            <button
              key={index}
              type="button"
              onClick={() => click(index)}
              aria-label={squareName(index)}
              className={`flex aspect-square cursor-pointer items-center justify-center text-[clamp(14px,4.5vw,30px)] leading-none ${
                dark ? "bg-[#1d4b50]" : "bg-[#dfd3b6]"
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

      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs uppercase tracking-wide text-[#e0a63c]">{turnLabel}</span>
        {(["w", "b"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => emit(board, s)}
            className={`rounded-md border px-3 py-1 font-semibold ${
              turn === s ? "border-[#e0a63c] bg-[#e0a63c] text-[#25150a]" : "border-[#f4ead8]/25 bg-[#0d2c2f]"
            }`}
          >
            {s === "w" ? whiteLabel : blackLabel}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange(boardToFen(Array(64).fill(null), suffix))}
          className="rounded-md border border-[#f4ead8]/25 bg-[#0d2c2f] px-3 py-1 font-semibold"
        >
          {clearLabel}
        </button>
      </div>
    </div>
  );
}

export default BoardEditor;
