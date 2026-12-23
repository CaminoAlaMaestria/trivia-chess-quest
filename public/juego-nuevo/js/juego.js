// Reglas del concurso. Son las de la versión anterior, con la pregunta final corregida:
// tras fallarla el jugador se queda en el centro y en su turno recibe otra.
import { ANIMALES, CATS, LANG } from "./textos.js";

export const ANILLO = 42; // 6 sectores de 7 casillas
export const PASOS = 5;   // 4 casillas de radio + el centro

export const esSede = (i) => i % 7 === 0;
export const catDeCasilla = (i) => (esSede(i) ? CATS[i / 7] : CATS[(i * 5 + 1) % 6]);
export const catDeRadio = (paso) => CATS[paso % 6];

export const MESA = 6;
export const BOTS = ["Tal", "Polgar", "Carlsen", "Anand", "Lasker"];

/** Nombre escrito por un jugador, limpio; vacío si no llega a las dos letras. */
export function limpiarNombre(s) {
  const n = String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 20).trim();
  return n.length >= 2 ? n : "";
}

/** numJug personas; con bots, se completa la mesa hasta seis. perfiles: nombre y dibujo de cada persona. */
export function nuevaPartida({ numJug, nivelId, pack = null, bots = false, perfiles = [] }) {
  const total = bots ? MESA : numJug;
  const jugadores = ANIMALES.slice(0, total).map((a, i) => {
    const bot = i >= numJug ? BOTS[i - numJug] : null;
    const perfil = (!bot && perfiles[i]) || {};
    return {
      i, animal: a.id, color: a.color, sector: i % 6, pos: (i % 6) * 7, fase: "anillo", paso: 0,
      bot, alias: limpiarNombre(perfil.nombre), foto: perfil.foto || null, tiempo: 0,
      quesitos: new Set(), racha: 0, aciertos: 0, intentos: 0, puntos: 0,
      porCat: Object.fromEntries(CATS.map((c) => [c.id, [0, 0]])),
    };
  });
  return { jugadores, turno: 0, nivelId, pack, acto: 0, inicio: Date.now(), ganador: null, marcas: {} };
}

export const personas = (p) => p.jugadores.filter((j) => !j.bot);
export const nombre = (j) => j.bot || j.alias || ANIMALES.find((a) => a.id === j.animal)[LANG];

/** Probabilidad de que un bot acierte: sigue a las personas de la mesa y se queda algo por debajo. */
export function aciertoBot(p) {
  const [bien, total] = personas(p).reduce(([b, t], j) => [b + j.aciertos, t + j.intentos], [0, 0]);
  const humano = (bien + 2) / (total + 4); // al empezar, 50 %
  return Math.min(0.75, Math.max(0.25, 0.1 + humano * 0.7));
}
export const actual = (p) => p.jugadores[p.turno];
export const completo = (j) => j.quesitos.size >= 6;

/** Clave de la casilla donde está la ficha (para las marcas de acierto y fallo). */
export const casillaDe = (j) => (j.fase === "anillo" ? `r${j.pos}` : j.fase === "radio" && j.paso ? `s${j.sector}k${j.paso}` : null);

/**
 * Calcula una tirada con el color de la ruleta.
 * tipo: "pregunta", "final" o "salida" (llega a su casilla de salida y no hay pregunta).
 * recorrido: estados sucesivos de la ficha, para animarla.
 */
export function tirada(j, catId) {
  const recorrido = [];
  if (j.fase === "centro") return { recorrido, tipo: "final", cat: catId };
  if (j.fase === "radio") {
    const paso = j.paso + 1;
    if (paso >= PASOS) return { recorrido: [{ fase: "centro", paso: PASOS }], tipo: "final", cat: catId };
    return { recorrido: [{ fase: "radio", paso }], tipo: "pregunta", cat: catDeRadio(paso).id };
  }
  const salida = j.sector * 7;
  const vuelve = completo(j);
  let pos = j.pos;
  for (let k = 0; k < ANILLO; k++) {
    pos = (pos + 1) % ANILLO;
    recorrido.push({ pos });
    if (vuelve && pos === salida) break;
    if (catDeCasilla(pos).id === catId) break;
  }
  if (vuelve && pos === salida) {
    recorrido.push({ fase: "radio", paso: 0 });
    return { recorrido, tipo: "salida", cat: catId };
  }
  return { recorrido, tipo: "pregunta", cat: catDeCasilla(pos).id };
}

/** Etiqueta de la pregunta según lo que está en juego. */
export function enJuego(j, catId) {
  if (j.fase === "centro") return "final";
  if (j.fase === "radio") return "camino";
  if (j.quesitos.has(catId)) return esSede(j.pos) ? "sede" : "";
  if (esSede(j.pos)) return "quesito";
  return j.racha >= 2 ? "racha" : "";
}

export function resolver(p, j, catId, bien, extra = 0) {
  const sede = j.fase === "anillo" && esSede(j.pos);
  const res = { bien, quesito: null, porRacha: false, final: false, puntos: 0 };
  j.intentos++;
  j.porCat[catId][1]++;
  const casilla = casillaDe(j);
  if (casilla) p.marcas[casilla] = bien;
  if (!bien) { j.racha = 0; return res; }
  j.aciertos++;
  j.porCat[catId][0]++;
  j.racha++;
  res.puntos = (j.fase === "centro" ? 300 : sede ? 200 : 100) + extra;
  j.puntos += res.puntos;
  if (j.fase === "centro") { res.final = true; p.ganador = j.i; }
  else if (sede && !j.quesitos.has(catId)) { j.quesitos.add(catId); res.quesito = catId; j.racha = 0; }
  else if (j.racha >= 3 && !j.quesitos.has(catId)) { j.quesitos.add(catId); res.quesito = catId; res.porRacha = true; j.racha = 0; }
  return res;
}

/** Quien acierta repite turno. */
export function pasarTurno(p, acierto) {
  if (!acierto && p.jugadores.length > 1) p.turno = (p.turno + 1) % p.jugadores.length;
}

/** 0 apertura, 1 medio juego (alguien tiene 2 quesitos), 2 final (alguien tiene 4). */
export function actoDe(p) {
  const max = Math.max(...p.jugadores.map((j) => j.quesitos.size));
  return max >= 4 ? 2 : max >= 2 ? 1 : 0;
}

export function clasificacion(p) {
  return [...p.jugadores].sort((a, b) =>
    (b.i === p.ganador) - (a.i === p.ganador) || b.quesitos.size - a.quesitos.size || b.puntos - a.puntos);
}
