// Efectos generados en el propio móvil (sin ficheros de audio).
import { AJ } from "./ajustes.js";

let ctx = null;
function audio() {
  if (!AJ.sonido) return null;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch { return null; }
  return ctx;
}

function tono(f, dur, { tipo = "sine", vol = 0.14, en = 0, hasta = 0 } = {}) {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + en;
  o.type = tipo;
  o.frequency.setValueAtTime(f, t0);
  if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

/** Aplauso: muchas palmadas cortas de ruido filtrado. */
function aplauso(seg = 1.6, vol = 0.22) {
  const c = audio();
  if (!c) return;
  const n = Math.floor(c.sampleRate * seg);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  const palma = Math.floor(c.sampleRate * 0.014);
  for (let k = 0; k < seg * 130; k++) {
    const ini = Math.floor(Math.random() * (n - palma));
    const fuerza = Math.sin(Math.PI * (ini / n)) * (0.35 + Math.random() * 0.65);
    for (let i = 0; i < palma; i++) d[ini + i] += (Math.random() * 2 - 1) * fuerza * Math.exp((-6 * i) / palma);
  }
  const src = c.createBufferSource(), filtro = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf;
  filtro.type = "bandpass";
  filtro.frequency.value = 1700;
  filtro.Q.value = 0.6;
  g.gain.value = vol;
  src.connect(filtro).connect(g).connect(c.destination);
  src.start();
}

export const SFX = {
  toque: () => tono(520, 0.07, { vol: 0.08 }),
  tic: () => tono(1400, 0.04, { tipo: "square", vol: 0.035 }),
  paso: () => tono(430, 0.09, { tipo: "triangle", vol: 0.12, hasta: 620 }),
  acierto: () => [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.22, { tipo: "triangle", en: i * 0.08 })),
  fallo: () => { tono(220, 0.35, { tipo: "sawtooth", vol: 0.09, hasta: 120 }); tono(165, 0.45, { tipo: "sawtooth", vol: 0.07, en: 0.18, hasta: 90 }); },
  quesito: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tono(f, 0.3, { en: i * 0.07, vol: 0.11 })),
  apremio: () => tono(880, 0.08, { tipo: "square", vol: 0.05 }),
  aplauso,
  fanfarria: () => {
    [[523, 0], [523, 0.16], [523, 0.32], [698, 0.5], [880, 0.82], [784, 1.04], [880, 1.26], [1047, 1.46]]
      .forEach(([f, en]) => tono(f, en > 1.4 ? 0.8 : 0.2, { tipo: "sawtooth", vol: 0.06, en }));
    setTimeout(() => aplauso(2.6, 0.28), 900);
  },
};
