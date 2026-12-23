// Banco de preguntas: fichero base + packs marcados para el Trivial + cambios del editor.
import { normalizar } from "./interprete.js";
import { LANG } from "./textos.js";

const SB = "https://xqtddgjzbopcpczirvnn.supabase.co/rest/v1";
const KEY = "sb_publishable_GxG5gHFjWoaC2VVl9wQ8ww_vFViWDwW"; // clave pública, la misma de la web actual

async function json(url, opciones = {}, ms = 8000) {
  const ctl = new AbortController();
  const reloj = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...opciones, signal: ctl.signal });
    if (!r.ok) throw new Error(r.status);
    return r.status === 204 ? null : await r.json();
  } finally { clearTimeout(reloj); }
}
const sb = (ruta) => json(`${SB}/${ruta}`, { headers: { apikey: KEY } });
/** Funciones de la base de datos (clasificación). Ver entrega/trivial-chess/clasificacion.sql. */
export const rpc = (funcion, datos = {}) => json(`${SB}/rpc/${funcion}`, {
  method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify(datos),
});

const CAMPOS = "categoria,nivel,pregunta,opciones,correcta,fen";

// Errores comprobados del banco. Cada uno se aplica solo si la pregunta sigue mal.
const CORRECCIONES = [
  { p: "Mate en 1: las blancas juegan y dan mate. ¿Cuál es la jugada?",
    si: (q) => q.opciones[q.correcta] === "Dh7#",
    a: { opciones: ["De8#", "Dc3", "De7", "Df2"], correcta: 0 } },
  { p: "Estudia el diagrama: las blancas dan mate en 2 con un sacrificio de dama en h7. ¿Motivo táctico?",
    si: (q) => q.fen?.startsWith("r5k1/5ppp/8/8/2B5"),
    a: { fen: "5r1k/4Nppp/8/5Q2/8/1R6/5PPP/6K1 w - - 0 1" } },
  { p: "Mate en 2: pieza clave para desviar al defensor.",
    si: (q) => q.fen?.startsWith("2r3k1/5ppp"),
    a: { fen: "3r2k1/5ppp/8/8/Q7/8/5PPP/4R1K1 w - - 0 1" } },
  { p: "Las negras salvan tablas manteniendo la torre en la tercera fila. ¿Qué defensa es?",
    si: (q) => q.fen?.startsWith("8/8/8/4k3"),
    a: { fen: "4k3/7R/r7/4PK2/8/8/8/8 b - - 0 1" } },
  { p: "¿Qué campeón mundial murió sin haber perdido nunca su título en un match?",
    si: (q) => q.opciones[q.correcta] === "Alexander Alekhine",
    a: { pregunta: "¿Qué campeón mundial murió siendo todavía campeón?" } },
  { p: "¿Cómo se llama el mate con dama y caballo en el que el rey queda ahogado en h7?",
    si: (q) => q.opciones[q.correcta] === "Mate de Anastasia",
    a: { pregunta: "¿Cómo se llama el mate que da un caballo a un rey encerrado por sus propias piezas?",
      opciones: ["Mate de la coz", "Mate del pastor", "Mate de Boden", "Mate de Legal"], correcta: 0 } },
  { p: "En esta posición clásica del mate de Philidor o de la coz, ¿cuál es la jugada brillante de las blancas que fuerza el mate ahogado?",
    si: (q) => q.fen?.startsWith("5r1k/6ppp/"),
    a: { fen: "5r1k/6pp/7N/8/8/8/Q5PP/6K1 w - - 0 1" } },
  { p: "En este modelo típico del mate de Boden con la columna b abierta y la diagonal c1-h6 dominada por el alfil de f4, ¿qué jugada blanca da jaque mate inmediato?",
    si: (q) => q.fen?.startsWith("2kr1b1r/p4ppp/2p4/"),
    a: { fen: "2kr1b1r/p4ppp/2p5/8/2B1PB2/8/PPP2PPP/2KR4 w - - 0 1" } },
  { p: "Aprovechando la debilidad letal de casillas negras y la presencia del alfil en h6, ¿cuál es la jugada con la que las blancas asestan jaque mate directo?",
    si: (q) => q.fen?.startsWith("6k1/5p1p/5QpB/"),
    a: { fen: "r5k1/5p1p/5QpB/8/8/8/8/6K1 w - - 0 1" } },
  { p: "¿Quién es el actual referente del ajedrez indio nacido en 2005?",
    si: (q) => q.opciones[q.correcta] === "Gukesh Dommaraju",
    a: { pregunta: "¿Quién es el actual referente del ajedrez indio nacido en 2006?" } },
  { p: "¿Qué jugadora china fue campeona mundial femenina múltiples veces?",
    si: (q) => q.opciones.includes("Ju Wenjun") && q.opciones[q.correcta] === "Hou Yifan",
    a: { opciones: ["Hou Yifan", "Zhu Chen", "Tan Zhongyi", "Lei Tingjie"], correcta: 0 } },
];

export function corregir(lista) {
  const mapa = new Map(CORRECCIONES.map((c) => [normalizar(c.p), c]));
  return lista.map((q) => {
    const c = mapa.get(normalizar(q.pregunta));
    return c && c.si(q) ? { ...q, ...c.a } : q;
  });
}

const valida = (q) => q && q.pregunta && Array.isArray(q.opciones) && q.opciones.length > 1
  && Number.isInteger(q.correcta) && q.correcta >= 0 && q.correcta < q.opciones.length;

const claveOverride = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, " ").trim().slice(0, 180);

export async function cargarBanco(packId) {
  if (packId) {
    const filas = await sb(`pack_questions?select=${CAMPOS}&order=orden&pack_id=eq.${encodeURIComponent(packId)}`);
    return filas.filter(valida);
  }
  let banco = [];
  try { banco = (await json("data/preguntas.json", { cache: "no-store" })).preguntas; } catch {}
  const [extra, cambios] = await Promise.all([
    sb(`pack_questions?select=${CAMPOS}&en_trivial=eq.true&limit=500`).catch(() => []),
    json("/api/public/trivia-overrides", { cache: "no-store" }).catch(() => []),
  ]);
  if (Array.isArray(extra)) banco = banco.concat(extra);
  if (Array.isArray(cambios) && cambios.length) {
    const porClave = new Map();
    const nuevas = [];
    for (const o of cambios) {
      if (o.base_key) porClave.set(o.base_key, o);
      else if (!o.hidden) nuevas.push(o);
    }
    const limpiar = (o) => ({ categoria: o.categoria, nivel: o.nivel, pregunta: o.pregunta, opciones: o.opciones, correcta: o.correcta, fen: o.fen || null });
    banco = banco.map((q) => {
      const o = porClave.get(claveOverride(q.pregunta));
      return !o ? q : o.hidden ? null : limpiar(o);
    }).filter(Boolean).concat(nuevas.map(limpiar));
  }
  return corregir(banco.filter(valida));
}

const ORDEN = ["iniciacion", "basico1", "basico2", "medio", "avanzado", "experto"];

/** Elige una pregunta sin repetir; si no hay de esa categoría o nivel, usa la más parecida. */
export function siguientePregunta(banco, categoria, nivelId, usadas) {
  const n = Math.max(0, ORDEN.indexOf(nivelId));
  const cercanos = [...ORDEN].sort((a, b) => Math.abs(ORDEN.indexOf(a) - n) - Math.abs(ORDEN.indexOf(b) - n));
  const grupos = [
    ...cercanos.map((niv) => banco.filter((q) => q.categoria === categoria && q.nivel === niv)),
    banco.filter((q) => q.categoria === categoria),
    banco,
  ];
  for (const grupo of grupos) {
    if (!grupo.length) continue;
    let libres = grupo.filter((q) => !usadas.has(q.pregunta));
    if (!libres.length) { grupo.forEach((q) => usadas.delete(q.pregunta)); libres = grupo; }
    const q = libres[Math.floor(Math.random() * libres.length)];
    usadas.add(q.pregunta);
    return q;
  }
  return null;
}

const CAMPOS_PACK = "id,name,author_name,nivel,lang,description";
export const listarPacks = () => sb(`packs?select=${CAMPOS_PACK}&order=created_at.desc&limit=100`);
export const datosPack = async (id) => (await sb(`packs?select=${CAMPOS_PACK}&id=eq.${encodeURIComponent(id)}`))[0] || null;
export async function contarPorPack() {
  const filas = await sb("pack_questions?select=pack_id&limit=1000");
  const n = {};
  for (const f of filas) n[f.pack_id] = (n[f.pack_id] || 0) + 1;
  return n;
}

/* Traducción al inglés con el mismo servicio y caché que la versión anterior. */
const TR_KEY = "trivialAjedrez.tr.v2";
const cache = () => { try { return JSON.parse(localStorage.getItem(TR_KEY) || "{}"); } catch { return {}; } };

export async function traducir(q) {
  if (LANG === "es" || !q || q.__tr) return q;
  const textos = [q.pregunta, ...q.opciones].map((x) => String(x).trim());
  const c = cache();
  const local = c[LANG] || {};
  const faltan = [...new Set(textos.filter((x) => !local[x]))];
  if (faltan.length) {
    try {
      const r = await json("/api/public/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ texts: faltan, lang: LANG }) });
      Object.assign(local, r.items || {});
      c[LANG] = local;
      localStorage.setItem(TR_KEY, JSON.stringify(c));
    } catch {}
  }
  q.pregunta = local[textos[0]] || q.pregunta;
  q.opciones = q.opciones.map((o, i) => local[textos[i + 1]] || o);
  q.__tr = textos.every((x) => local[x]);
  return q;
}
