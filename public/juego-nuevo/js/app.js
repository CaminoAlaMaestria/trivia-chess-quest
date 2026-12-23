// El concurso: pantallas y orden del programa.
import { LANG, setLang, t, azar, CATS, cat, nombreCat, NIVELES, nivel, nombreNivel, trofeoNivel, descNivel, ANIMALES } from "./textos.js";
import { AJ, guardar, vitrina, darTrofeo, vaciarVitrina } from "./ajustes.js";
import { callar, decir, pedirMicro } from "./voz.js";
import { comando, numeroJugadores, nivelHablado } from "./interprete.js";
import { cargarBanco, siguientePregunta, traducir, listarPacks, contarPorPack, datosPack, rpc } from "./preguntas.js";
import { nuevaPartida, nombre, actual, completo, tirada, enJuego, resolver, pasarTurno, actoDe, clasificacion, MESA, BOTS, personas, aciertoBot, limpiarNombre } from "./juego.js";
import { crearTablero, crearRuleta, quesera } from "./tablero.js";
import { PROBLEMAS, srcPieza, matriz } from "./ajedrez.js";
import { h, espera, barajar, nuevaPantalla, anfitriona, indicadorMicro, oir, quitarOido, podios, dialogo, vozTotal, cuandoLibre } from "./nucleo.js";
import { pantallaPregunta, pantallaVF, pantallaReto } from "./rondas.js";
import { SFX } from "./sonido.js";
import { bicho, figura } from "./animales.js";
import { pedirDibujo } from "./foto.js";

// El creador de packs sigue en la web de Lovable.
const WEB = location.hostname.endsWith("lovable.app") ? "" : "https://trivia-chess-quest.lovable.app";
const PRIVACIDAD = "https://shadow-codes-estudio.vercel.app/privacidad/trivial-chess";
const CONTACTO = "shadow.codes.estudio@gmail.com";

let partida = null;
let banco = [];
let usadas = new Set();
let pack = null;
let problemas = [];

/* ---------- navegación ---------- */
const apilar = () => { if (!history.state?.sub) history.pushState({ sub: true }, ""); };
window.addEventListener("popstate", () => {
  if (partida && !partida.terminada) { apilar(); salir(); } else inicio();
});

async function salir() {
  const si = await dialogo(h("p", {}, t("confirmarSalir")), [[t("continuar"), false, "secundario"], [t("salir"), true]]);
  if (si) inicio();
}

function barraSimple(titulo) {
  return h("header", { class: "barra" },
    h("button", { type: "button", class: "icono-boton", "aria-label": t("volver"), onclick: inicio }, "←"),
    h("h1", {}, titulo), h("span", { class: "hueco" }));
}

function cabecera() {
  const voz = h("button", {
    type: "button", class: `icono-boton${AJ.vozPresentadora ? "" : " apagado"}`, "aria-pressed": String(AJ.vozPresentadora), "aria-label": t("ajVozPres"),
    onclick: () => {
      AJ.vozPresentadora = !AJ.vozPresentadora;
      guardar();
      if (!AJ.vozPresentadora) callar();
      voz.classList.toggle("apagado", !AJ.vozPresentadora);
      voz.setAttribute("aria-pressed", String(AJ.vozPresentadora));
    },
  }, "🗣");
  return h("header", { class: "barra" },
    h("button", { type: "button", class: "icono-boton", "aria-label": t("salir"), onclick: salir }, "✕"),
    h("ol", { class: "actos" }, ["apertura", "medio", "final"].map((k, i) =>
      h("li", { class: i === partida.acto ? "actual" : i < partida.acto ? "hecho" : "", "aria-current": i === partida.acto ? "step" : null }, t(k)))),
    voz);
}

const concursantes = (n) => t(n === 1 ? "concursante1" : "jugadoresN", { n });

/* ---------- portada ---------- */
function inicio() {
  partida = null;
  const p = nuevaPantalla("inicio");
  const a = anfitriona();
  const menu = (icono, texto, alPulsar) => h("button", { type: "button", class: "boton secundario", onclick: () => { SFX.toque(); alPulsar(); } },
    h("span", { "aria-hidden": "true" }, icono), texto);
  p.poner(
    h("header", { class: "marca" }, h("p", { class: "antetitulo" }, t("antetitulo")), h("h1", {}, t("titulo"))),
    a.el,
    h("div", { class: "atril", "aria-hidden": "true" }),
    h("nav", { class: "menu" },
      h("button", { type: "button", class: "boton grande", onclick: () => { SFX.toque(); pack = null; preparar(); } }, t("jugar")),
      h("button", { type: "button", class: "boton grande voz", onclick: activarVoz },
        h("span", {}, `🎙 ${t("jugarVoz")}`), h("small", {}, t("jugarVozDesc"))),
      h("div", { class: "menu-fila" }, menu("🏅", t("clasificacion"), () => verClasificacion()), menu("🗂", t("packs"), verPacks), menu("🏆", t("vitrina"), verVitrina), menu("⚙️", t("ajustes"), verAjustes)),
      h("div", { class: "enlaces" }, h("button", { type: "button", class: "enlace", onclick: reglas }, t("comoSeJuega")))));
  a.decir(t("bienvenida"), { leer: false });
}

async function activarVoz() {
  AJ.responderVoz = AJ.leerPreguntas = AJ.vozPresentadora = true;
  guardar();
  pack = null;
  await pedirMicro();
  preparar();
}

function reglas() {
  dialogo(h("div", {}, h("h2", {}, t("comoSeJuega")), h("p", { html: t("reglas") }), h("p", { class: "nota" }, t("ayudaVoz"))), [[t("cerrar"), true]]);
}

/* ---------- preparar la partida ---------- */
function preparar() {
  apilar();
  const p = nuevaPantalla("preparar");
  const a = anfitriona({ mini: true });
  const micro = indicadorMicro();
  let n = AJ.numJug, nv = AJ.nivel, bots = AJ.conBots;
  // Nombre y dibujo de cada asiento: se recuerdan para la próxima partida.
  const perfiles = Array.from({ length: MESA }, (_, i) => ({ nombre: "", foto: null, ...AJ.perfiles?.[i] }));
  const recordar = () => { AJ.perfiles = perfiles; AJ.conBots = bots; guardar(); };
  const zonaJug = h("div", { class: "selector-jug", role: "radiogroup", "aria-label": t("cuantos") });
  const zonaBots = h("div", { class: "zona-bots" });
  const asientos = h("ul", { class: "asientos" });
  const zonaNivel = h("div", { class: "selector-nivel", role: "radiogroup", "aria-label": t("nivel") });
  const info = h("p", { class: "nota" });
  const clubes = h("datalist", { id: "clubes" });
  const club = h("input", {
    type: "text", class: "campo", list: "clubes", maxlength: "60", autocomplete: "off", value: AJ.club,
    placeholder: t("club"), "aria-label": t("club"), oninput: (e) => { AJ.club = e.target.value; guardar(); },
  });

  const asiento = (i) => {
    const x = ANIMALES[i];
    const retrato = h("button", { type: "button", class: "retrato-asiento" });
    const pintarRetrato = () => {
      retrato.setAttribute("aria-label", t("fotoDe", { nombre: limpiarNombre(perfiles[i].nombre) || x[LANG] }));
      retrato.replaceChildren(figura({ animal: x.id, color: x.color, foto: perfiles[i].foto }, { gestos: false }), h("span", { "aria-hidden": "true" }, "📷"));
    };
    retrato.addEventListener("click", async () => {
      quitarOido();
      const dibujo = await pedirDibujo({ actual: perfiles[i].foto });
      if (!p.vigente() || dibujo === null) return;
      perfiles[i].foto = dibujo || null;
      recordar();
      pintarRetrato();
    });
    pintarRetrato();
    return h("li", { style: `--c:${x.color}` }, retrato, h("input", {
      type: "text", class: "campo", maxlength: "20", autocomplete: "off", value: perfiles[i].nombre,
      placeholder: t("tuNombre"), "aria-label": t("nombreDe", { animal: x[LANG] }),
      oninput: (e) => { perfiles[i].nombre = e.target.value; recordar(); },
    }));
  };

  const pintarMesa = () => {
    zonaJug.replaceChildren(...[1, 2, 3, 4, 5, 6].map((k) => h("button", {
      type: "button", class: `chip${k === n ? " sel" : ""}`, role: "radio", "aria-checked": String(k === n),
      "aria-label": concursantes(k), onclick: () => { n = k; SFX.toque(); pintarMesa(); },
    }, `${k}`)));
    asientos.replaceChildren(...Array.from({ length: n }, (_, i) => asiento(i)));
    zonaBots.replaceChildren();
    if (n === MESA) return;
    zonaBots.append(h("label", { class: "ajuste" }, h("span", {}, `🤖 ${t("conBots", { n: MESA - n })}`),
      h("input", { type: "checkbox", checked: bots, onchange: (e) => { bots = e.target.checked; recordar(); pintarMesa(); } })));
    if (bots) {
      zonaBots.append(h("ul", { class: "lista-bots", "aria-label": "Bots" }, ANIMALES.slice(n).map((x, k) =>
        h("li", {}, bicho(x.id, { gestos: false }), h("span", {}, BOTS[k])))));
    }
  };
  const pintarNivel = () => {
    zonaNivel.replaceChildren(...NIVELES.map((x) => h("button", {
      type: "button", class: `nivel${x.id === nv ? " sel" : ""}`, role: "radio", "aria-checked": String(x.id === nv),
      onclick: () => { nv = x.id; SFX.toque(); pintarNivel(); },
    }, h("img", { src: srcPieza(x.pieza), alt: "" }), h("span", {}, nombreNivel(x.id)), h("small", {}, `${x.seg} s`))));
    info.textContent = t("infoNivel", { desc: descNivel(nv), seg: nivel(nv).seg, trofeo: trofeoNivel(nv) });
  };
  const comenzar = () => { recordar(); empezar(n, nv, bots); };
  const modo = h("input", {
    type: "checkbox", checked: AJ.responderVoz,
    onchange: async (e) => {
      AJ.responderVoz = AJ.leerPreguntas = e.target.checked;
      if (e.target.checked) { await pedirMicro(); if (p.vigente()) a.decir(t("modoVozOn")).then(escucharAqui); }
      else quitarOido();
      guardar();
    },
  });
  p.poner(
    barraSimple(t("jugar")),
    a.el,
    h("section", { class: "panel" },
      pack && h("p", { class: "pack-activo" }, t("packActivo", { n: pack.name })),
      h("h2", {}, t("cuantos")), zonaJug, zonaBots,
      h("h2", {}, t("tusJugadores")), asientos, club, clubes,
      h("p", { class: "nota" }, t(pack ? "sinRankingPack" : "avisoRanking"))),
    h("section", { class: "panel" },
      h("h2", {}, t("nivel")), zonaNivel, info,
      h("label", { class: "ajuste" }, h("span", {}, `🎙 ${t("modoVoz")}`), modo)),
    micro,
    h("button", { type: "button", class: "boton grande", onclick: comenzar }, t("empezar")));
  pintarMesa();
  pintarNivel();
  rpc("clasificacion_clubes").then((filas) => clubes.replaceChildren(...filas.map((c) => h("option", { value: c.nombre })))).catch(() => {});

  const voz = (alts) => {
    const k = numeroJugadores(alts), x = nivelHablado(alts), c = comando(alts);
    const conBots = alts.some((s) => /\b(sin|no|without) bots?\b/i.test(s)) ? false : alts.some((s) => /\b(con|with) bots?\b/i.test(s)) ? true : null;
    if (!k && !x && conBots === null && (c === "empezar" || c === "continuar")) return comenzar();
    if (k) n = k;
    if (x) nv = x;
    if (conBots !== null) { bots = conBots; recordar(); }
    pintarMesa();
    pintarNivel();
    quitarOido();
    const dicho = [k && concursantes(k), x && t("nivelElegido", { n: nombreNivel(x) }), conBots !== null && t(conBots ? "botsSi" : "botsNo")].filter(Boolean).join(". ");
    a.decir(dicho || t("modoVozOn"), { leer: true }).then(escucharAqui);
  };
  const escucharAqui = () => { if (p.vigente()) oir(voz); };
  a.decir(AJ.responderVoz ? t("modoVozOn") : t("cuantos")).then(escucharAqui);
}

async function empezar(n, nv, bots) {
  AJ.numJug = n;
  AJ.nivel = nv;
  guardar();
  SFX.toque();
  const p = nuevaPantalla("cartel");
  const a = anfitriona();
  p.poner(a.el, h("p", { class: "cargando" }, t("preparando")));
  a.escribir(t("preparando"));
  try { banco = await cargarBanco(pack?.id); } catch { banco = []; }
  if (!p.vigente()) return;
  if (!banco.length) {
    p.poner(a.el, h("button", { type: "button", class: "boton", onclick: inicio }, t("volver")));
    a.decir(t("sinPreguntas"));
    return;
  }
  usadas = new Set();
  problemas = [];
  partida = nuevaPartida({ numJug: n, nivelId: nv, pack, bots: bots && n < MESA, perfiles: AJ.perfiles });
  presentacion();
}

/* ---------- presentación de concursantes ---------- */
function presentacion() {
  const p = nuevaPantalla("presentacion");
  const a = anfitriona();
  const micro = indicadorMicro();
  let hecho = false;
  const seguir = cuandoLibre(() => { if (hecho || !p.vigente()) return; hecho = true; turnoTablero(); });
  p.poner(
    cabecera(), a.el,
    h("h2", { class: "rotulo" }, t("presentacion")),
    h("ul", { class: `desfile n${partida.jugadores.length}` }, partida.jugadores.map((j, i) =>
      h("li", { class: j.bot ? "bot" : "", style: `--c:${j.color};--i:${i}` }, figura(j), h("div", { class: "peana" }, h("span", {}, nombre(j)))))),
    micro,
    h("button", { type: "button", class: "boton", onclick: seguir }, t("saltar")));
  SFX.aplauso(2);
  const dicho = a.decir(`${t("presentacion")} ${partida.jugadores.map(nombre).join(", ")}. ${t("suerte", { nombre: nombre(actual(partida)) })}`);
  dicho.then(() => { if (p.vigente()) oir((alts) => { if (["continuar", "empezar"].includes(comando(alts))) seguir(); }); });
  Promise.all([dicho, espera(3200 + partida.jugadores.length * 300)]).then(() => espera(700)).then(seguir);
}

/* ---------- el tablero y la ruleta ---------- */
function mensajeTurno(j) {
  const n = { nombre: nombre(j) };
  if (j.fase === "centro") return t("otraFinal", n);
  if (j.fase === "radio") return t(j.paso ? "turno" : "subir", n);
  return t(completo(j) ? "vuelta" : "turno", n);
}

function turnoTablero(aviso = "") {
  const p = nuevaPantalla("mesa-juego", { escena: AJ.tapete === "ninguno" ? "noche" : AJ.tapete });
  const a = anfitriona({ mini: true });
  const micro = indicadorMicro();
  const tb = crearTablero(partida);
  const ruleta = crearRuleta();
  let girando = false, rapido = false;
  const deBots = !!actual(partida).bot;
  const boton = deBots
    ? h("button", { type: "button", class: "boton secundario girar", onclick: () => { rapido = true; boton.disabled = true; } }, t("saltarBots"))
    : h("button", { type: "button", class: "boton grande girar", onclick: girar }, h("span", { class: "mini-ruleta", "aria-hidden": "true" }), t("girar"));
  const caja = h("div", { class: "caja-podios" }, podios(partida));
  p.poner(cabecera(), a.el, h("div", { class: "mesa" }, tb.el, ruleta.el), micro, boton, caja);

  const mensaje = [aviso, mensajeTurno(actual(partida))].filter(Boolean).join(" ");
  const voz = (alts) => {
    const c = comando(alts);
    if (["girar", "continuar", "empezar"].includes(c)) girar();
    else if (c === "repetir") contar(mensaje);
  };
  async function contar(texto) {
    quitarOido();
    await a.decir(texto);
    if (p.vigente() && !girando) oir(voz);
  }

  async function girar() {
    if (girando || !p.vigente()) return;
    girando = true;
    boton.disabled = true;
    callar();
    quitarOido();
    const i = Math.floor(Math.random() * CATS.length);
    const color = CATS[i];
    SFX.toque();
    await ruleta.girar(i, SFX.tic);
    if (!p.vigente()) return;
    const dicho = a.decir(t("ruleta", { cat: nombreCat(color.id) }));
    await espera(650);
    ruleta.ocultar();
    const j = actual(partida);
    const r = tirada(j, color.id);
    for (const estado of r.recorrido) {
      Object.assign(j, estado);
      tb.colocar();
      tb.saltar(j.i);
      SFX.paso();
      await espera(estado.fase ? 420 : 190);
      if (!p.vigente()) return;
    }
    if (r.tipo === "salida") {
      girando = false;
      boton.disabled = false;
      contar(t("salida", { nombre: nombre(j) }));
      return;
    }
    await dicho;
    if (r.tipo === "final") await a.decir(r.recorrido.length ? t("preguntaFinal", { nombre: nombre(j) }) : t("centro"));
    await espera(450);
    if (!p.vigente()) return;
    if (r.tipo !== "final" && r.cat === "problemas" && !partida.pack && Math.random() < 0.5) turnoReto(r.cat);
    else turnoPregunta(r.cat);
  }

  if (deBots) jugarBots();
  else contar(mensaje);

  // Los turnos de los bots se ven en el propio tablero, sin abrir la pregunta.
  async function jugarBots() {
    const pausa = async (ms) => {
      if (!rapido) await espera(ms);
      while (p.vigente() && (document.hidden || document.querySelector("dialog[open]"))) await espera(300);
    };
    if (aviso) a.escribir(aviso);
    await pausa(aviso ? 1600 : 500);
    while (p.vigente() && actual(partida).bot) {
      const j = actual(partida);
      const elegido = azar(CATS).id;
      a.escribir(t("botGira", { nombre: nombre(j), cat: nombreCat(elegido) }));
      const r = tirada(j, elegido);
      for (const estado of r.recorrido) {
        Object.assign(j, estado);
        tb.colocar();
        tb.saltar(j.i);
        SFX.paso();
        await pausa(estado.fase ? 260 : 110);
        if (!p.vigente()) return;
      }
      if (r.tipo === "salida") continue;
      await pausa(650);
      if (!p.vigente()) return;
      const bien = Math.random() < aciertoBot(partida);
      const res = resolver(partida, j, r.cat, bien, bien ? Math.floor(Math.random() * 40) : 0);
      let msg = t(bien ? "botBien" : "botMal", { nombre: nombre(j), cat: nombreCat(r.cat) });
      if (res.quesito) msg += " " + t(res.porRacha ? "racha" : "quesito", { cat: nombreCat(res.quesito), nombre: nombre(j) });
      if (bien) { SFX.acierto(); if (res.quesito) SFX.quesito(); } else SFX.fallo();
      if (!res.final) pasarTurno(partida, bien);
      tb.colocar();
      tb.marcas();
      caja.replaceChildren(podios(partida));
      if ((res.quesito || res.final) && !rapido) await a.decir(msg);
      else a.escribir(msg);
      await pausa(1200);
      if (!p.vigente()) return;
      if (res.final) return resultados();
      const acto = actoDe(partida);
      if (acto > partida.acto) {
        partida.acto = acto;
        return cambioDeActo(acto);
      }
    }
    if (p.vigente()) turnoTablero();
  }
}

/* ---------- preguntas y retos del turno ---------- */
function etiquetaDe(j, catId) {
  return {
    final: t("centro"), camino: t("camino", { n: j.paso }), sede: t("sede"), quesito: t("paraQuesito"), racha: t("paraRacha"),
  }[enJuego(j, catId)] || "";
}

function siguienteProblema() {
  if (!problemas.length) problemas = barajar([...PROBLEMAS.keys()]);
  return PROBLEMAS[problemas.pop()];
}

async function turnoPregunta(catId) {
  const actualPartida = partida;
  const j = actual(partida);
  const q = { ...siguientePregunta(banco, catId, partida.nivelId, usadas) };
  if (LANG === "en") await traducir(q);
  if (partida !== actualPartida) return;
  const ronda = pantallaPregunta({ partida, catId, q, etiqueta: etiquetaDe(j, catId), segundos: nivel(partida.nivelId).seg, cabecera });
  cerrarTurno(ronda, j, catId);
}

function turnoReto(catId) {
  const j = actual(partida);
  const ronda = pantallaReto({
    partida, problema: siguienteProblema(), titulo: t("reto"), etiqueta: etiquetaDe(j, catId),
    segundos: Math.max(45, nivel(partida.nivelId).seg), cabecera, color: cat("problemas").color,
  });
  cerrarTurno(ronda, j, catId);
}

async function cerrarTurno(ronda, j, catId) {
  const r = await ronda.respuesta;
  if (!ronda.vigente()) return;
  j.tiempo += r.tardado;
  const res = resolver(partida, j, catId, r.bien, r.bien ? Math.round(r.fraccion * 50) : 0);
  let msg = r.bien ? azar(t("bien")) : `${r.porTiempo ? t("tiempo") : azar(t("mal"))} ${r.solucion}`;
  if (res.quesito) msg += " " + t(res.porRacha ? "racha" : "quesito", { cat: nombreCat(res.quesito), nombre: nombre(j) });
  if (res.bien) {
    SFX.acierto();
    if (res.quesito) SFX.quesito();
    SFX.aplauso(res.quesito || res.final ? 2.2 : 1);
  } else SFX.fallo();
  if (!res.final) {
    pasarTurno(partida, res.bien);
    if (partida.jugadores.length > 1) msg += " " + t(res.bien ? "sigue" : "pasa", { nombre: nombre(actual(partida)) });
  }
  await ronda.despedir(msg, { bien: res.bien, puntos: res.puntos });
  if (res.final) return resultados();
  const acto = actoDe(partida);
  if (acto > partida.acto) {
    partida.acto = acto;
    return cambioDeActo(acto);
  }
  turnoTablero();
}

/* ---------- entre actos ---------- */
function cambioDeActo(acto) {
  const anuncio = t(acto === 1 ? "faseMedio" : "faseFinal");
  if (!AJ.relampago) return turnoTablero(anuncio);
  if (acto === 1) cartel(t("relampago"), `${anuncio} ${t("relampagoIntro")}`, rondaRelampago);
  else cartel(t("reto"), `${anuncio} ${t("retoIntro")}`, rondaReto);
}

function cartel(titulo, texto, continuar, cuerpo = null, pausa = 4500) {
  const p = nuevaPantalla("cartel");
  const a = anfitriona({ mini: Boolean(cuerpo) }); // con marcador hace falta el sitio
  const micro = indicadorMicro();
  let hecho = false;
  const seguir = cuandoLibre(() => { if (hecho || !p.vigente()) return; hecho = true; continuar(); });
  p.poner(cabecera(), a.el, h("h2", { class: cuerpo ? "rotulo" : "rotulo grande" }, titulo), cuerpo, micro,
    h("button", { type: "button", class: "boton", onclick: seguir }, t("continuar")));
  SFX.aplauso(1.4);
  const dicho = a.decir(texto);
  dicho.then(() => { if (p.vigente()) oir((alts) => { if (["continuar", "empezar", "girar"].includes(comando(alts))) seguir(); }); });
  Promise.all([dicho, espera(pausa)]).then(() => espera(800)).then(seguir);
}

const desdeElTurno = () => partida.jugadores.map((_, k) => partida.jugadores[(partida.turno + k) % partida.jugadores.length]);

/** Una prueba de una ronda especial: espera la respuesta, puntúa y despide. */
async function puntuar(ronda, j, valor) {
  const r = await ronda.respuesta;
  if (!ronda.vigente()) return new Promise(() => {});
  const puntos = r.bien ? valor : 0;
  j.puntos += puntos;
  j.tiempo += r.tardado;
  if (r.bien) SFX.acierto(); else SFX.fallo();
  await ronda.despedir(r.bien ? azar(t("bien")) : `${r.porTiempo ? t("tiempo") : azar(t("mal"))} ${r.solucion}`, { bien: r.bien, puntos });
}

async function rondaRelampago() {
  const esta = partida, turno = partida.turno;
  const porCabeza = personas(partida).length <= 3 ? 3 : 2;
  for (const j of desdeElTurno()) {
    for (let k = 0; k < porCabeza; k++) {
      if (j.bot) { if (Math.random() < aciertoBot(partida) + 0.15) j.puntos += 50; continue; }
      partida.turno = j.i;
      const q = { ...siguientePregunta(banco, azar(CATS).id, partida.nivelId, usadas) };
      if (LANG === "en") await traducir(q);
      if (partida !== esta) return;
      const falsas = [...q.opciones.keys()].filter((i) => i !== q.correcta);
      const propuesta = Math.random() < 0.5 ? q.correcta : azar(falsas);
      await puntuar(pantallaVF({ partida, q, propuesta, segundos: 15, cabecera, titulo: `${t("relampago")} · ${nombre(j)}` }), j, 50);
    }
  }
  partida.turno = turno;
  parcial();
}

async function rondaReto() {
  const turno = partida.turno;
  for (const j of desdeElTurno()) {
    if (j.bot) { if (Math.random() < aciertoBot(partida) - 0.1) j.puntos += 150; continue; }
    partida.turno = j.i;
    await puntuar(pantallaReto({
      partida, problema: siguienteProblema(), titulo: `${t("reto")} · ${nombre(j)}`,
      etiqueta: t("turnoRelampago", { nombre: nombre(j) }), segundos: 60, cabecera,
    }), j, 150);
  }
  partida.turno = turno;
  parcial();
}

function marcador(final) {
  return h("ol", { class: "clasificacion" }, clasificacion(partida).map((j, k) =>
    h("li", { style: `--c:${j.color}` },
      h("span", { class: "puesto" }, `${k + 1}`),
      figura(j, { gestos: false }),
      h("div", { class: "datos" }, h("strong", {}, nombre(j), j.bot && " 🤖"),
        h("span", {}, `${j.puntos} ${t("puntos")}${final ? ` · ${t("aciertos")} ${j.aciertos}/${j.intentos}` : ""}`)),
      quesera(j.quesitos, 46),
      final && !j.bot && h("div", { class: "barras" }, CATS.map((c) => {
        const [ok, total] = j.porCat[c.id];
        const pct = total ? Math.round((ok / total) * 100) : 0;
        return h("div", { role: "img", "aria-label": `${nombreCat(c.id)}: ${ok}/${total}`, title: `${nombreCat(c.id)}: ${ok}/${total}` },
          h("span", {}, h("i", { style: `height:${total ? Math.max(6, pct) : 0}%;background:${c.color}` })),
          h("b", {}, total ? `${pct}%` : "–"), h("small", {}, c.icono));
      })))));
}

function parcial() {
  const orden = clasificacion(partida);
  const linea = (j) => `${nombre(j)}: ${j.puntos} ${t("puntos")}`;
  // Con la mesa llena solo se dice quién va en cabeza y cómo van las personas: el marcador ya está en pantalla.
  const dichos = orden.length > 3
    ? [t("enCabeza", { nombre: nombre(orden[0]), n: orden[0].puntos }), ...orden.slice(1).filter((j) => !j.bot).map(linea)]
    : orden.map(linea);
  const texto = `${[t("clasificacionT"), ...dichos].join(". ")}.`;
  cartel(t("clasificacionT"), texto, () => turnoTablero(), marcador(false), 5000);
}

/* ---------- final ---------- */
function confeti() {
  return h("div", { class: "confeti", "aria-hidden": "true" }, Array.from({ length: 70 }, (_, i) =>
    h("i", { style: `left:${Math.random() * 100}%;background:${CATS[i % 6].color};animation-delay:${Math.random() * 2.5}s;animation-duration:${2.6 + Math.random() * 2}s` })));
}

function resultados() {
  const esta = partida;
  const j = esta.jugadores[esta.ganador];
  const niv = nivel(esta.nivelId);
  esta.terminada = true;
  if (!j.bot) darTrofeo(niv.id);
  const seg = Math.round((Date.now() - esta.inicio) / 1000);
  const dur = `${String(Math.floor(seg / 60)).padStart(2, "0")}:${String(seg % 60).padStart(2, "0")}`;
  const p = nuevaPantalla("resultados");
  const a = anfitriona({ mini: true });
  const texto = t(j.bot ? "ganaBot" : "gana", { nombre: nombre(j), trofeo: trofeoNivel(niv.id) });
  const apuntado = h("div", { class: "apuntado", role: "status" });
  p.poner(
    barraSimple(t("resultados")),
    h("div", { class: "campeon" },
      figura(j, { titulo: nombre(j) }),
      !j.bot && h("img", { class: "pieza", src: srcPieza(niv.pieza), alt: trofeoNivel(niv.id) })),
    a.el,
    apuntado,
    marcador(true),
    h("p", { class: "nota" }, t("tiempoPartida", { t: dur })),
    h("div", { class: "acciones" },
      h("button", { type: "button", class: "boton grande", onclick: () => preparar() }, t("otraVez")),
      h("button", { type: "button", class: "boton secundario", onclick: () => verClasificacion() }, t("clasificacion")),
      h("button", { type: "button", class: "boton secundario", onclick: verVitrina }, t("vitrina")),
      h("button", { type: "button", class: "boton secundario", onclick: inicio }, t("inicio"))),
    confeti());
  apuntar(esta, apuntado);
  SFX.fanfarria();
  setTimeout(() => { if (p.vigente()) a.decir(texto); }, 2300);
  a.escribir(texto);
}

/** Manda a la clasificación el resultado de quienes escribieron su nombre (los packs no puntúan). */
async function apuntar(esta, zona) {
  if (esta.pack) return zona.replaceChildren(t("sinRankingPack"));
  const jugaron = personas(esta).filter((j) => j.intentos || j.puntos);
  const conNombre = jugaron.filter((j) => j.alias);
  if (!conNombre.length) return zona.replaceChildren(jugaron.length ? t("sinNombre") : "");
  zona.replaceChildren(t("guardando"));
  const envios = await Promise.allSettled(conNombre.filter((j) => !j.apuntado).map(async (j) => {
    await rpc("apuntar_resultado", {
      p_nombre: j.alias, p_animal: j.animal, p_quesitos: j.quesitos.size, p_puntos: j.puntos,
      p_tiempo: Math.max(1, Math.round(j.tiempo)), p_nivel: esta.nivelId, p_lang: LANG, p_club: AJ.club.trim() || null,
    });
    j.apuntado = true;
  }));
  if (envios.every((e) => e.status === "fulfilled")) zona.replaceChildren(t("guardado", { nombres: conNombre.map(nombre).join(", ") }));
  else zona.replaceChildren(t("noGuardado"), h("button", { type: "button", class: "enlace", onclick: () => apuntar(esta, zona) }, t("reintentar")));
}

/* ---------- clasificación ---------- */
const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

async function verClasificacion(pestana = "individual") {
  apilar();
  partida = null;
  const p = nuevaPantalla("clasificacion-pantalla");
  const individual = pestana === "individual";
  const lista = h("ol", { class: "ranking" }, h("li", { class: "vacio" }, t("cargando")));
  p.poner(
    barraSimple(t("clasificacion")),
    h("div", { class: "pestanas" }, ["individual", "clubes"].map((k) => h("button", {
      type: "button", class: `boton${k === pestana ? "" : " secundario"}`, "aria-pressed": String(k === pestana),
      onclick: () => { if (k !== pestana) { SFX.toque(); verClasificacion(k); } },
    }, t(k)))),
    h("p", { class: "nota" }, t(individual ? "rankingD" : "clubesD")),
    lista,
    h("p", { class: "legal" }, h("a", { href: `mailto:${CONTACTO}?subject=${encodeURIComponent(t("denunciarNombre"))}` }, `⚑ ${t("denunciarNombre")}`)));
  const vacio = (clave) => lista.replaceChildren(h("li", { class: "vacio" }, t(clave)));
  try {
    let filas = await rpc(individual ? "clasificacion_individual" : "clasificacion_clubes");
    if (!p.vigente()) return;
    if (!individual) filas = filas.filter((c) => c.partidas);
    if (!filas.length) return vacio("rankingVacio");
    lista.replaceChildren(...filas.map((f, k) => h("li", { class: k < 3 ? `podio p${k + 1}` : "" },
      h("span", { class: "puesto" }, `${k + 1}`),
      individual && bicho(f.animal, { gestos: false }),
      h("div", { class: "datos" }, h("strong", {}, f.nombre),
        h("span", {}, individual
          ? [t(f.quesitos === 1 ? "quesito1" : "quesitosN", { n: f.quesitos }), reloj(f.tiempo), nombreNivel(f.nivel)].join(" · ")
          : [f.ciudad, t(f.jugadores === 1 ? "jugadorClub1" : "jugadoresClub", { n: f.jugadores }), t("mejor", { n: f.mejor })].filter(Boolean).join(" · "))),
      h("small", {}, `${individual ? f.puntos : f.total} ${t("puntos")}`))));
  } catch {
    if (p.vigente()) vacio("sinRanking");
  }
}

/* ---------- vitrina, ajustes y packs ---------- */
function verVitrina() {
  apilar();
  partida = null;
  const p = nuevaPantalla("vitrina");
  const v = vitrina();
  p.poner(
    barraSimple(t("vitrinaT")),
    h("p", { class: "nota" }, t("vitrinaD")),
    h("ul", { class: "trofeos" }, NIVELES.map((n) => {
      const veces = v[n.id] || 0;
      return h("li", { class: veces ? "ganado" : "" },
        h("img", { src: srcPieza(n.pieza), alt: "" }), h("strong", {}, trofeoNivel(n.id)),
        h("span", {}, `${nombreNivel(n.id)} · ${veces ? `×${veces}` : t("bloqueado")}`));
    })),
    h("button", {
      type: "button", class: "boton secundario",
      onclick: async () => {
        if (await dialogo(h("p", {}, t("confirmarVaciar")), [[t("volver"), false, "secundario"], [t("vaciar"), true]])) { vaciarVitrina(); verVitrina(); }
      },
    }, t("vaciar")));
}

function verAjustes() {
  apilar();
  const p = nuevaPantalla("ajustes");
  const interruptor = (clave, texto, despues) => h("label", { class: "ajuste" }, h("span", {}, texto),
    h("input", { type: "checkbox", checked: AJ[clave], onchange: (e) => { AJ[clave] = e.target.checked; guardar(); despues?.(e.target.checked); } }));
  const lista = (etiqueta, valor, opciones, alElegir) => h("label", { class: "ajuste" }, h("span", {}, etiqueta),
    h("select", { onchange: (e) => alElegir(e.target.value) },
      opciones.map(([v, texto]) => h("option", { value: v, selected: String(v) === String(valor) }, texto))));
  const muestra = h("div", { class: "muestra-piezas", "aria-hidden": "true" });
  const pintarMuestra = () => muestra.replaceChildren(...matriz("rnbqkbnr/8/8/8/8/8/8/RNBQKBNR")[7].slice(0, 5)
    .concat("P").map((c) => h("img", { src: srcPieza(c), alt: "" })));
  pintarMuestra();
  p.poner(
    barraSimple(t("ajustes")),
    h("section", { class: "panel" },
      interruptor("vozPresentadora", t("ajVozPres")),
      interruptor("leerPreguntas", t("ajLeer")),
      interruptor("responderVoz", t("ajVoz"), (v) => v && pedirMicro()),
      h("p", { class: "nota" }, t("vozAyuda")),
      lista(t("ajVel"), AJ.velocidad, [[0.85, "×0,85"], [1, "×1"], [1.2, "×1,2"], [1.45, "×1,45"]],
        (v) => { AJ.velocidad = +v; guardar(); decir(t("bienvenida"), { forzar: true }); }),
      interruptor("sonido", t("ajSonido")),
      interruptor("relampago", t("ajRelampago")),
      lista(t("ajPiezas"), AJ.piezas, [["cburnett", "Cburnett"], ["merida", "Merida"], ["fantasy", "Fantasy"]],
        (v) => { AJ.piezas = v; guardar(); pintarMuestra(); }),
      muestra,
      lista(t("ajFondo"), AJ.tapete, Object.entries(t("fondos")), (v) => { AJ.tapete = v; guardar(); }),
      lista(t("ajIdioma"), LANG, [["es", "Español"], ["en", "English"]], (v) => { setLang(v); verAjustes(); })),
    h("p", { class: "legal" },
      h("a", { href: PRIVACIDAD }, t("privacidad")), " · ", h("a", { href: "piezas/LICENCIAS.txt" }, t("creditos"))));
}

async function verPacks() {
  apilar();
  const p = nuevaPantalla("packs");
  const lista = h("ul", { class: "lista-packs" }, h("li", {}, t("cargandoPacks")));
  p.poner(barraSimple(t("packsT")), h("p", { class: "nota" }, t("packsD")), lista,
    h("a", { class: "boton secundario", href: `${WEB}/packs` }, t("crearPack")));
  try {
    const [packs, cuenta] = await Promise.all([listarPacks(), contarPorPack()]);
    if (!p.vigente()) return;
    const conPreguntas = packs.filter((x) => cuenta[x.id]);
    lista.replaceChildren(...(conPreguntas.length ? conPreguntas.map((x) => h("li", {},
      h("div", {}, h("strong", {}, x.name),
        h("span", {}, [x.author_name && t("por", { a: x.author_name }), t("preguntasN", { n: cuenta[x.id] }), x.lang?.toUpperCase()].filter(Boolean).join(" · ")),
        h("a", { class: "denunciar", href: `mailto:${CONTACTO}?subject=${encodeURIComponent(`${t("denunciar")} pack: ${x.name}`)}&body=${encodeURIComponent(`Pack ${x.id}\n`)}` }, `⚑ ${t("denunciar")}`)),
      h("button", { type: "button", class: "boton", "aria-label": `${t("jugarPack")}: ${x.name}`, onclick: () => { pack = x; preparar(); } }, t("jugar"))))
      : [h("li", {}, t("sinPacks"))]));
  } catch {
    if (p.vigente()) lista.replaceChildren(h("li", {}, t("errorPacks")));
  }
}

/* ---------- arranque ---------- */
async function iniciar() {
  const id = new URLSearchParams(location.search).get("pack");
  if (id) {
    try { pack = await datosPack(id); } catch {}
    if (pack) return preparar();
  }
  inicio();
}
iniciar();
