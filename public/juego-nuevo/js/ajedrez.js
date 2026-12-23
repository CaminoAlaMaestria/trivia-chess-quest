// Tablero de ajedrez (diagramas y retos), problemas y descripción hablada de la posición.
import { Chess } from "../vendor/chess.js";
import { LANG } from "./textos.js";
import { AJ } from "./ajustes.js";

export { Chess };

// Los 8 problemas de la versión anterior, con tres errores corregidos:
// el del mate del pastor no se podía jugar y a los dos de apertura les faltaba un caballo negro.
export const PROBLEMAS = [
  { es: ["Mate en 1", "Juegan las blancas: encuentra el mate en 1.", "Ta8# (mate del pasillo)."],
    en: ["Mate in 1", "White to move: find the mate in 1.", "Ra8# (back-rank mate)."],
    fen: "6k1/5ppp/8/8/8/8/8/R6K w - - 0 1", sol: ["a1a8"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1 con la dama.", "Da8#, apoyada por el rey blanco."],
    en: ["Mate in 1", "White to move: mate in 1 with the queen.", "Qa8#, supported by the white king."],
    fen: "6k1/8/6K1/8/8/8/8/7Q w - - 0 1", sol: ["h1a8"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1 aprovechando f7.", "Dxf7# (mate del pastor): el alfil de c4 defiende a la dama."],
    en: ["Mate in 1", "White to move: mate in 1 exploiting f7.", "Qxf7# (scholar's mate): the bishop on c4 protects the queen."],
    fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4", sol: ["h5f7"], mate: true },
  { es: ["Mejor jugada", "Juegan las blancas: ¿cuál es la mejor jugada?", "Cxg5 gana la dama negra, que está indefensa."],
    en: ["Best move", "White to move: what is the best move?", "Nxg5 wins the undefended black queen."],
    fen: "rnb1kbnr/pppp1ppp/8/6q1/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 1", sol: ["f3g5"] },
  { es: ["Apertura", "Apertura Italiana: juega la tercera jugada de las blancas.", "3.Ac4, la Apertura Italiana."],
    en: ["Opening", "Italian Game: play White's third move.", "3.Bc4, the Italian Game."],
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", sol: ["f1c4"] },
  { es: ["Apertura", "Apertura Española: juega la tercera jugada de las blancas.", "3.Ab5, la Apertura Española."],
    en: ["Opening", "Ruy López: play White's third move.", "3.Bb5, the Ruy López."],
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", sol: ["f1b5"] },
  { es: ["Apertura", "Defensa Siciliana: juega la respuesta negra a 1.e4.", "1...c5, la Defensa Siciliana."],
    en: ["Opening", "Sicilian Defence: play Black's reply to 1.e4.", "1...c5, the Sicilian Defence."],
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1", sol: ["c7c5"] },
  { es: ["Apertura", "Gambito de Dama: juega la segunda jugada de las blancas.", "2.c4, el Gambito de Dama."],
    en: ["Opening", "Queen's Gambit: play White's second move.", "2.c4, the Queen's Gambit."],
    fen: "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2", sol: ["c2c4"] },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1.", "Cf7#, el mate de la coz."],
    en: ["Mate in 1", "White to move: mate in 1.", "Nf7#, the smothered mate."],
    fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1", sol: ["g5f7"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1.", "Tg8#, el mate árabe."],
    en: ["Mate in 1", "White to move: mate in 1.", "Rg8#, the Arabian mate."],
    fen: "7k/7p/5N2/8/8/8/8/6RK w - - 0 1", sol: ["g1g8"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1.", "Th3#, el mate de Anastasia."],
    en: ["Mate in 1", "White to move: mate in 1.", "Rh3#, Anastasia's mate."],
    fen: "5r2/4Nppk/8/8/8/3R4/8/6K1 w - - 0 1", sol: ["d3h3"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1.", "Aa6#, el mate de Boden."],
    en: ["Mate in 1", "White to move: mate in 1.", "Ba6#, Boden's mate."],
    fen: "2kr4/3p4/8/8/5B2/8/8/4KB2 w - - 0 1", sol: ["f1a6"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1.", "De6#, el mate de las charreteras."],
    en: ["Mate in 1", "White to move: mate in 1.", "Qe6#, the epaulette mate."],
    fen: "3rkr2/8/8/8/8/8/4Q3/4K3 w - - 0 1", sol: ["e2e6"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1.", "Dh7#, el mate de Damiano."],
    en: ["Mate in 1", "White to move: mate in 1.", "Qh7#, Damiano's mate."],
    fen: "5rk1/6p1/6P1/8/8/8/8/4K2Q w - - 0 1", sol: ["h1h7"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1.", "Tb8#, el mate con las dos torres."],
    en: ["Mate in 1", "White to move: mate in 1.", "Rb8#, the two-rook mate."],
    fen: "6k1/R7/1R6/8/8/8/8/6K1 w - - 0 1", sol: ["b6b8"], mate: true },
  { es: ["Mate en 1", "Juegan las blancas: mate en 1.", "Dxg7#, con el alfil de f6 apoyando."],
    en: ["Mate in 1", "White to move: mate in 1.", "Qxg7#, supported by the bishop on f6."],
    fen: "r4rk1/ppp2ppp/5B2/8/6Q1/8/PPP2PPP/6K1 w - - 0 1", sol: ["g4g7"], mate: true },
  { es: ["Mate en 1", "Juegan las negras: mate en 1.", "Ta1#, el mate del pasillo."],
    en: ["Mate in 1", "Black to move: mate in 1.", "Ra1#, the back-rank mate."],
    fen: "r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1", sol: ["a8a1"], mate: true },
  { es: ["Táctica", "Juegan las blancas: encuentra la horquilla.", "Cd6+ da jaque y ataca a la dama."],
    en: ["Tactics", "White to move: find the fork.", "Nd6+ gives check and attacks the queen."],
    fen: "2q1k3/8/8/1N6/8/8/8/6K1 w - - 0 1", sol: ["b5d6"] },
  { es: ["Táctica", "Juegan las blancas: gana la dama con una enfilada.", "Te1+ obliga al rey a apartarse y cae la dama."],
    en: ["Tactics", "White to move: win the queen with a skewer.", "Re1+ forces the king away and the queen falls."],
    fen: "4q3/8/8/4k3/8/8/8/R5K1 w - - 0 1", sol: ["a1e1"] },
];

export function matriz(fen) {
  return String(fen).trim().split(/\s+/)[0].split("/").map((f) => {
    const r = [];
    for (const c of f) {
      if (/\d/.test(c)) for (let k = 0; k < +c; k++) r.push("");
      else r.push(c);
    }
    return r;
  });
}
export const fenValido = (fen) => {
  const m = fen && matriz(fen);
  return !!m && m.length === 8 && m.every((f) => f.length === 8 && f.every((c) => c === "" || "prnbqkPRNBQK".includes(c)));
};
export const turnoFen = (fen) => (String(fen).split(/\s+/)[1] === "b" ? "b" : "w");

const NOMBRES = {
  es: { k: "rey", q: "dama", r: "torre", b: "alfil", n: "caballo", p: "peón", w: ["blanco", "blanca"], bl: ["negro", "negra"], vacia: "vacía" },
  en: { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn", w: ["white", "white"], bl: ["black", "black"], vacia: "empty" },
};
const nombrePieza = (c) => {
  const n = NOMBRES[LANG], t = c.toLowerCase(), color = c === t ? n.bl : n.w;
  const fem = t === "q" || t === "r" ? 1 : 0;
  return LANG === "es" ? `${n[t]} ${color[fem]}` : `${color[0]} ${n[t]}`;
};
export const srcPieza = (c, juego = AJ.piezas) => `piezas/${juego}/${c === c.toUpperCase() ? "w" : "b"}${c.toUpperCase()}.svg`;

/** "Mueven las blancas. Blancas: rey en g1, peones en f2 y g2. Negras: ..." */
export function describir(fen) {
  const m = matriz(fen);
  const es = LANG === "es";
  const lista = (blancas) => {
    const porTipo = new Map();
    m.forEach((fila, r) => fila.forEach((c, col) => {
      if (!c || (c === c.toUpperCase()) !== blancas) return;
      const t = c.toLowerCase();
      if (!porTipo.has(t)) porTipo.set(t, []);
      porTipo.get(t).push(`${"abcdefgh"[col]} ${8 - r}`);
    }));
    const n = NOMBRES[LANG];
    const plural = { es: { r: "torres", p: "peones", q: "damas", b: "alfiles", n: "caballos" }, en: { r: "rooks", p: "pawns", q: "queens", b: "bishops", n: "knights" } }[LANG];
    return [..."kqrbnp"].filter((t) => porTipo.has(t)).map((t) => {
      const s = porTipo.get(t);
      const nombre = s.length > 1 ? plural[t] : n[t];
      const casillas = s.length > 1 ? s.slice(0, -1).join(", ") + (es ? " y " : " and ") + s.at(-1) : s[0];
      return `${nombre} ${es ? "en" : "on"} ${casillas}`;
    }).join(", ");
  };
  const mueven = turnoFen(fen) === "b" ? (es ? "Juegan las negras." : "Black to move.") : (es ? "Juegan las blancas." : "White to move.");
  return es ? `${mueven} Blancas: ${lista(true)}. Negras: ${lista(false)}.` : `${mueven} White: ${lista(true)}. Black: ${lista(false)}.`;
}

/**
 * Dibuja un tablero. Con alTocar es interactivo (botones); sin él es un diagrama.
 * Devuelve { seleccionar(casilla, destinos), marcar(de, a, clase), pintar(fen) }.
 */
export function crearTablero(fen, { alTocar, juego = AJ.piezas } = {}) {
  const cont = document.createElement("div");
  cont.className = "ajedrez" + (alTocar ? " interactivo" : "");
  cont.setAttribute("role", alTocar ? "group" : "img");
  if (!alTocar) cont.setAttribute("aria-label", describir(fen));
  const celdas = {};
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = "abcdefgh"[c] + (8 - r);
      const d = document.createElement(alTocar ? "button" : "div");
      d.className = "cas " + ((r + c) % 2 ? "os" : "cl");
      d.dataset.sq = sq;
      if (alTocar) { d.type = "button"; d.addEventListener("click", () => alTocar(sq)); }
      if (c === 0) d.dataset.fila = 8 - r;
      if (r === 7) d.dataset.col = "abcdefgh"[c];
      cont.appendChild(d);
      celdas[sq] = d;
    }
  }
  const pintar = (f) => {
    const m = matriz(f);
    for (const [sq, d] of Object.entries(celdas)) {
      const col = sq.charCodeAt(0) - 97, r = 8 - +sq[1];
      const p = m[r][col];
      d.innerHTML = p ? `<img src="${srcPieza(p, juego)}" alt="" draggable="false">` : "";
      if (alTocar) d.setAttribute("aria-label", `${sq}, ${p ? nombrePieza(p) : NOMBRES[LANG].vacia}`);
    }
  };
  pintar(fen);
  const limpiar = (...clases) => Object.values(celdas).forEach((d) => d.classList.remove(...clases));
  return {
    el: cont,
    pintar,
    seleccionar(sq, destinos = []) {
      limpiar("sel", "destino");
      if (sq) celdas[sq].classList.add("sel");
      destinos.forEach((x) => celdas[x].classList.add("destino"));
    },
    marcar(de, a, clase) {
      limpiar("sel", "destino", "bien", "mal", "pista");
      [de, a].forEach((x) => celdas[x]?.classList.add(clase));
    },
  };
}
