// Voz de la presentadora (síntesis) y respuestas habladas (reconocimiento del navegador).
import { LANG, bcp47 } from "./textos.js";
import { AJ } from "./ajustes.js";
import { notacionHablada } from "./interprete.js";

const synth = window.speechSynthesis;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const soportaHabla = !!synth && "SpeechSynthesisUtterance" in window;
export const soportaEscucha = !!SR;

let voces = [];
const cargarVoces = () => { voces = synth?.getVoices() || []; };
if (soportaHabla) {
  cargarVoces();
  synth.addEventListener?.("voiceschanged", cargarVoces);
}
function elegirVoz() {
  const exacta = bcp47().toLowerCase();
  const de = (v) => v.lang.replace("_", "-").toLowerCase();
  return voces.find((v) => de(v) === exacta && v.localService) || voces.find((v) => de(v) === exacta)
    || voces.find((v) => de(v).startsWith(LANG)) || null;
}

const oyentes = new Set();
export function alHablar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }
const avisar = (v) => oyentes.forEach((f) => f(v));

let turno = 0;
let resolverActual = null;

let cancelado = 0;
export function callar() {
  turno++;
  if (soportaHabla && (synth.speaking || synth.pending)) { synth.cancel(); cancelado = Date.now(); }
  resolverActual?.();
  resolverActual = null;
  avisar(false);
}

/** Lee un texto. Con forzar=true lee aunque la voz de la presentadora esté apagada. */
export function decir(texto, { forzar = false } = {}) {
  callar();
  if (!soportaHabla || (!AJ.vozPresentadora && !forzar) || !texto) return Promise.resolve();
  const mio = turno;
  // Chrome corta las locuciones largas: se trocea por frases.
  const partes = notacionHablada(texto, LANG).match(/[^.!?;:]+[.!?;:]*\s*/g) || [texto];
  const trozos = [];
  for (const p of partes) {
    if (trozos.length && (trozos[trozos.length - 1] + p).length < 160) trozos[trozos.length - 1] += p;
    else trozos.push(p);
  }
  return new Promise((resolver) => {
    resolverActual = resolver;
    let i = 0;
    const terminar = () => { if (mio !== turno) return; resolverActual = null; avisar(false); resolver(); };
    const siguiente = () => {
      if (mio !== turno) return;
      if (i >= trozos.length) return terminar();
      const frase = trozos[i++];
      const u = new SpeechSynthesisUtterance(frase);
      u.lang = bcp47();
      const v = elegirVoz();
      if (v) u.voice = v;
      u.rate = AJ.velocidad;
      let hecho = false;
      // Si el navegador no avisa al terminar, se sigue igualmente.
      const reloj = setTimeout(() => fin(), 2500 + (frase.length * 95) / AJ.velocidad);
      const fin = () => { if (hecho) return; hecho = true; clearTimeout(reloj); siguiente(); };
      u.onend = fin;
      u.onerror = fin;
      const margen = 120 - (Date.now() - cancelado);
      if (margen > 0) setTimeout(() => { if (mio === turno) synth.speak(u); }, margen);
      else synth.speak(u);
    };
    avisar(true);
    siguiente();
  });
}

/**
 * Escucha hasta que se llame a la función devuelta. Cada frase llega como lista de alternativas.
 * alEstado recibe "escuchando", "denegado" o "parado".
 */
export function escuchar(alFrase, alEstado = () => {}) {
  if (!SR) { alEstado("denegado"); return () => {}; }
  let activo = true;
  let rec = null;
  let fallos = 0;
  const arrancar = () => {
    if (!activo) return;
    rec = new SR();
    rec.lang = bcp47();
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    rec.onstart = () => alEstado("escuchando");
    rec.onresult = (e) => {
      if (!activo) return;
      const alts = [...e.results[e.results.length - 1]].map((a) => a.transcript);
      fallos = 0;
      alFrase(alts);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") {
        activo = false;
        alEstado("denegado");
      } else if (e.error !== "no-speech" && e.error !== "aborted") fallos++;
    };
    rec.onend = () => {
      if (activo && fallos < 4) setTimeout(arrancar, 250);
      else alEstado("parado");
    };
    try { rec.start(); } catch { setTimeout(arrancar, 500); }
  };
  arrancar();
  return () => {
    if (!activo) return;
    activo = false;
    try { rec?.abort(); } catch {}
    alEstado("parado");
  };
}

/** Pide el permiso del micrófono con un toque del usuario. */
export async function pedirMicro() {
  if (!SR) return false;
  try {
    const s = await navigator.mediaDevices?.getUserMedia({ audio: true });
    s?.getTracks().forEach((x) => x.stop());
    return true;
  } catch {
    return false;
  }
}
