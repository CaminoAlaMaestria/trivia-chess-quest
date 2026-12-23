// Piezas comunes: cambio de pantalla, presentadora, micrófono, cronómetro, podios y diálogos.
import { ondas } from "./ondas.js";
import { figura } from "./animales.js";
import { t } from "./textos.js";
import { AJ } from "./ajustes.js";
import { decir, callar, escuchar, alHablar, soportaEscucha } from "./voz.js";
import { nombre } from "./juego.js";
import { quesera } from "./tablero.js";
import { SFX } from "./sonido.js";

const app = document.getElementById("app");
const fondo = document.getElementById("fondo");

export function h(tag, attrs, ...hijos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "html") n.innerHTML = v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...hijos.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  return n;
}
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export function barajar(a) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [x[i], x[k]] = [x[k], x[i]];
  }
  return x;
}

/* ---------- pantallas ---------- */
let gen = 0;
let limpiezas = [];
export const vigente = (g) => g === gen;
export const actualGen = () => gen;
export const alCambiar = (f) => limpiezas.push(f);

/**
 * Deja la pantalla vacía y detiene lo que quedara de la anterior (voz, micro, relojes).
 * Los componentes se crean después y se colocan con poner().
 */
export function nuevaPantalla(clase, { escena = "estudio" } = {}) {
  gen++;
  limpiezas.forEach((f) => f());
  limpiezas = [];
  quitarOido();
  callar();
  document.querySelectorAll("dialog").forEach((d) => d.remove());
  app.className = `pantalla ${clase}`;
  app.replaceChildren();
  fondo.dataset.escena = escena;
  ondas(escena === "ondas");
  window.scrollTo(0, 0);
  const g = gen;
  return {
    g,
    vigente: () => g === gen,
    poner: (...nodos) => app.replaceChildren(...nodos.flat(Infinity).filter(Boolean)),
  };
}

const hayDialogo = () => !!document.querySelector("dialog[open]");
/** Devuelve fn aplazada mientras haya un diálogo abierto (para no avanzar solos por detrás). */
export function cuandoLibre(fn) {
  const intentar = () => (hayDialogo() ? void setTimeout(intentar, 400) : fn());
  return intentar;
}

/* ---------- presentadora: voz y bocadillo ---------- */
export const vozTotal = () => AJ.responderVoz || AJ.leerPreguntas;

export function anfitriona({ mini = false } = {}) {
  const globo = h("p", { class: "globo", role: "status", "aria-live": "polite" });
  const el = h("div", { class: `anfitriona${mini ? " mini" : ""}` },
    h("div", { class: "retrato" }, h("img", { src: "img/presentadora.webp", alt: "" })), globo);
  alCambiar(alHablar((v) => el.classList.toggle("hablando", v)));
  return {
    el,
    escribir(texto) { globo.textContent = texto; },
    /** Escribe en el bocadillo y lo lee en voz alta. */
    decir(texto, { voz = texto, leer = vozTotal() } = {}) {
      if (texto !== null) globo.textContent = texto;
      return decir(voz, { forzar: leer });
    },
  };
}

/* ---------- micrófono ---------- */
let pararOido = null;
let micro = null;
let avisadoDenegado = false;

export function indicadorMicro() {
  micro = h("p", { class: "micro", "aria-live": "off", hidden: true }, "");
  return micro;
}
let manejador = null;
function parar() {
  pararOido?.();
  pararOido = null;
  micro?.classList.remove("activo");
}
export function quitarOido() {
  manejador = null;
  parar();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { callar(); parar(); }
  else if (manejador) oir(manejador);
});
export function oir(alFrase) {
  quitarOido();
  if (!AJ.responderVoz) return;
  manejador = alFrase;
  if (document.hidden) return;
  if (!soportaEscucha) { if (micro) { micro.hidden = false; micro.textContent = t("micNoSoportado"); } return; }
  const g = gen;
  const caja = micro;
  pararOido = escuchar((alts) => {
    if (g !== gen) return;
    if (caja) caja.textContent = t("oido", { t: alts[0] });
    alFrase(alts);
  }, (estado) => {
    if (!caja || g !== gen) return;
    caja.hidden = false;
    caja.classList.toggle("activo", estado === "escuchando");
    if (estado === "escuchando" && !caja.textContent) caja.textContent = t("escuchando");
    if (estado === "denegado" && !avisadoDenegado) { avisadoDenegado = true; decir(t("micDenegado"), { forzar: true }); }
    if (estado === "denegado") caja.textContent = t("micDenegado");
  });
}

/* ---------- cronómetro ---------- */
export function crearCrono(segundos, alAgotar) {
  const barra = h("span", {});
  const texto = h("b", {}, `${segundos}`);
  const el = h("div", { class: "crono", role: "timer", "aria-label": `${segundos} s` }, h("div", { class: "pista" }, barra), texto);
  let resta = segundos * 1000, antes = 0, reloj = null, fin = false, ultimo = segundos;
  const pintar = () => {
    barra.style.transform = `scaleX(${Math.max(0, resta / (segundos * 1000))})`;
    const s = Math.max(0, Math.ceil(resta / 1000));
    texto.textContent = s;
    el.classList.toggle("apura", s <= 5);
    if (s !== ultimo && s <= 5 && s > 0) SFX.apremio();
    ultimo = s;
  };
  const tic = () => {
    const ahora = performance.now();
    if (!document.hidden && !hayDialogo()) resta -= Math.min(ahora - antes, 500); // al volver a la app no descuenta el tiempo fuera
    antes = ahora;
    pintar();
    if (resta <= 0) { api.parar(); alAgotar(); }
  };
  const api = {
    el,
    seguir() { if (fin || reloj) return; antes = performance.now(); reloj = setInterval(tic, 100); },
    pausar() { clearInterval(reloj); reloj = null; },
    parar() { fin = true; api.pausar(); },
    quedan: () => Math.max(0, Math.ceil(resta / 1000)),
    fraccion: () => Math.max(0, resta / (segundos * 1000)),
  };
  alCambiar(() => api.parar());
  pintar();
  return api;
}

/* ---------- podios ---------- */
export function podios(partida) {
  return h("ul", { class: `podios n${partida.jugadores.length}` }, partida.jugadores.map((j) =>
    h("li", { class: `${j.i === partida.turno ? "turno" : ""}${j.bot ? " bot" : ""}`, style: `--c:${j.color}`,
      "aria-label": `${nombre(j)}${j.bot ? " (bot)" : ""}: ${j.puntos} ${t("puntos")}, ${j.quesitos.size}/6` },
      figura(j),
      h("div", { class: "peana" }, quesera(j.quesitos, 30), h("strong", {}, `${j.puntos}`), h("span", {}, nombre(j))))));
}

/* ---------- diálogo ---------- */
export function dialogo(contenido, botones) {
  return new Promise((ok) => {
    const d = h("dialog", { class: "dialogo" }, contenido, h("div", { class: "acciones" },
      botones.map(([texto, valor, clase]) => h("button", { type: "button", class: `boton ${clase || ""}`, onclick: () => cerrar(valor) }, texto))));
    const cerrar = (v) => { d.close(); d.remove(); ok(v); };
    d.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(null); });
    document.body.appendChild(d);
    d.showModal();
  });
}
