// Las tres pruebas del plató: pregunta, verdadero/falso (relámpago) y reto del tablero.
// Cada una devuelve { respuesta, despedir, vigente }.
import { t, cat, nombreCat, LANG } from "./textos.js";
import { AJ } from "./ajustes.js";
import { callar } from "./voz.js";
import { comando, opcion, siNo, jugadaHablada, normalizar } from "./interprete.js";
import { crearTablero as diagrama, Chess, describir, fenValido } from "./ajedrez.js";
import { nombre, actual } from "./juego.js";
import { h, espera, barajar, nuevaPantalla, anfitriona, indicadorMicro, oir, quitarOido, crearCrono, podios, cuandoLibre } from "./nucleo.js";
import { SFX } from "./sonido.js";

/** Parte común: presentadora, micrófono, pie con "Continuar", podios y despedida. */
function marco(pantalla, partida) {
  const a = anfitriona({ mini: true });
  const micro = indicadorMicro();
  const pie = h("div", { class: "pie" });
  const caja = h("div", { class: "caja-podios" }, podios(partida));
  let entregar;
  const respuesta = new Promise((r) => { entregar = r; });

  function despedir(mensaje, { bien, puntos = 0 }) {
    caja.replaceChildren(podios(partida));
    const boton = h("button", { type: "button", class: "boton continuar" }, t("continuar"));
    pie.replaceChildren(puntos ? h("span", { class: "mas-puntos" }, `+${puntos}`) : "", boton);
    boton.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return new Promise((ok) => {
      let hecho = false;
      const seguir = cuandoLibre(() => {
        if (hecho || !pantalla.vigente()) return;
        hecho = true;
        callar();
        quitarOido();
        ok();
      });
      boton.addEventListener("click", seguir);
      const dicho = a.decir(mensaje);
      dicho.then(() => {
        if (hecho || !pantalla.vigente()) return;
        oir((alts) => { if (["continuar", "empezar", "girar"].includes(comando(alts))) seguir(); });
      });
      Promise.all([dicho, espera(bien ? 2200 : 4000)]).then(() => espera(AJ.responderVoz ? 1200 : 300)).then(seguir);
    });
  }
  return { a, micro, pie, caja, respuesta, entregar, despedir };
}

/** Lee algo y después vuelve a escuchar. */
function lector(pantalla, m, { alOir, terminado, crono }) {
  return {
    async leer(texto, { pausar = false } = {}) {
      if (terminado()) return;
      quitarOido();
      if (pausar) crono.pausar();
      await m.a.decir(null, { voz: texto, leer: true });
      if (!pantalla.vigente() || terminado()) return;
      crono.seguir();
      oir(alOir);
    },
  };
}

/** Arranque común: lee el enunciado si toca, pone en marcha el reloj y escucha. */
async function arrancar(pantalla, m, { bocadillo, lectura, alOir, terminado, crono }) {
  if (AJ.leerPreguntas) await m.a.decir(bocadillo, { voz: lectura(), leer: true });
  else m.a.decir(bocadillo);
  if (!pantalla.vigente() || terminado()) return;
  crono.seguir();
  oir(alOir);
}

const botonIcono = (icono, etiqueta, alPulsar) =>
  h("button", { type: "button", class: "icono-boton", "aria-label": etiqueta, title: etiqueta, onclick: alPulsar }, icono);

export function pantallaPregunta({ partida, catId, q, etiqueta, segundos, cabecera }) {
  const pantalla = nuevaPantalla("pregunta");
  const m = marco(pantalla, partida);
  const c = cat(catId);
  const orden = barajar([...q.opciones.keys()]);
  const textos = orden.map((i) => q.opciones[i]);
  let hecho = false;
  const terminado = () => hecho;
  const crono = crearCrono(segundos, () => responder(null, true));
  const tab = fenValido(q.fen) ? diagrama(q.fen) : null;
  const botones = orden.map((i, k) => h("button", { type: "button", class: "opcion", onclick: () => responder(i) },
    h("span", { class: "num" }, `${k + 1}`), h("span", { class: "txt" }, q.opciones[i])));
  const para = t("preguntaPara", { nombre: nombre(actual(partida)) });
  const lectura = () => [para, `${nombreCat(catId)}.`, etiqueta && `${etiqueta}`, q.pregunta, tab && t("hayDiagrama"),
    ...orden.map((i, k) => `${k + 1}: ${q.opciones[i]}.`)].filter(Boolean).join(" ");

  const voz = (alts) => {
    if (hecho) return;
    const exacta = alts.some((x) => textos.some((o) => normalizar(o) === normalizar(x)));
    const cmd = exacta ? null : comando(alts);
    if (cmd === "repetir") return v.leer(lectura(), { pausar: true });
    if (cmd === "tiempo") return v.leer(t("quedan", { s: crono.quedan() }));
    if (cmd === "tablero" && tab) return v.leer(describir(q.fen), { pausar: true });
    const k = opcion(alts, textos, LANG);
    if (k !== null) return responder(orden[k]);
    v.leer(t("noEntendido"));
  };
  const v = lector(pantalla, m, { alOir: voz, terminado, crono });

  function responder(i, porTiempo = false) {
    if (hecho || !pantalla.vigente()) return;
    hecho = true;
    const fraccion = crono.fraccion();
    crono.parar();
    quitarOido();
    callar();
    const bien = i === q.correcta;
    botones.forEach((b, k) => {
      b.disabled = true;
      if (orden[k] === q.correcta) b.classList.add("correcta");
      else if (orden[k] === i) b.classList.add("erronea");
    });
    m.entregar({ bien, porTiempo, fraccion, tardado: segundos * (1 - fraccion), solucion: t("laCorrecta", { r: q.opciones[q.correcta] }) });
  }

  pantalla.poner(
    cabecera(), m.a.el,
    h("section", { class: "tarjeta", style: `--c:${c.color}` },
      h("div", { class: "cinta" },
        h("span", { class: "cat" }, `${c.icono} ${nombreCat(catId)}`),
        etiqueta && h("em", {}, etiqueta),
        tab && botonIcono("♟", t("leerTablero"), () => v.leer(describir(q.fen), { pausar: true })),
        botonIcono("🔊", t("escuchar"), () => v.leer(lectura(), { pausar: true }))),
      h("h2", { class: "enunciado" }, q.pregunta),
      tab?.el,
      h("div", { class: `opciones${tab ? " dos" : ""}` }, botones),
      crono.el),
    m.micro, m.pie, m.caja);

  arrancar(pantalla, m, { bocadillo: [para, etiqueta].filter(Boolean).join(" "), lectura, alOir: voz, terminado, crono });
  return { respuesta: m.respuesta, despedir: m.despedir, vigente: pantalla.vigente };
}

export function pantallaVF({ partida, q, propuesta, segundos, cabecera, titulo }) {
  const pantalla = nuevaPantalla("pregunta relampago");
  const m = marco(pantalla, partida);
  const c = cat(q.categoria);
  const verdadera = propuesta === q.correcta;
  let hecho = false;
  const terminado = () => hecho;
  const crono = crearCrono(segundos, () => responder(null, true));
  const tab = fenValido(q.fen) ? diagrama(q.fen) : null;
  const botonSi = h("button", { type: "button", class: "opcion si", onclick: () => responder(true) }, h("span", { class: "num", "aria-hidden": "true" }, "✓"), h("span", { class: "txt" }, t("si")));
  const botonNo = h("button", { type: "button", class: "opcion no", onclick: () => responder(false) }, h("span", { class: "num", "aria-hidden": "true" }, "✗"), h("span", { class: "txt" }, t("no")));
  const lectura = () => `${titulo}. ${q.pregunta} ${t("respuestaPropuesta")}: ${q.opciones[propuesta]}. ${t("esCorrecta")}`;

  const voz = (alts) => {
    if (hecho) return;
    const cmd = comando(alts);
    if (cmd === "repetir") return v.leer(lectura(), { pausar: true });
    if (cmd === "tiempo") return v.leer(t("quedan", { s: crono.quedan() }));
    if (cmd === "tablero" && tab) return v.leer(describir(q.fen), { pausar: true });
    const r = siNo(alts);
    if (r !== null) return responder(r);
    v.leer(t("ayudaVF"));
  };
  const v = lector(pantalla, m, { alOir: voz, terminado, crono });

  function responder(dice, porTiempo = false) {
    if (hecho || !pantalla.vigente()) return;
    hecho = true;
    const fraccion = crono.fraccion();
    crono.parar();
    quitarOido();
    callar();
    const bien = dice === verdadera;
    botonSi.disabled = botonNo.disabled = true;
    (verdadera ? botonSi : botonNo).classList.add("correcta");
    if (!bien && dice !== null) (dice ? botonSi : botonNo).classList.add("erronea");
    m.entregar({ bien, porTiempo, fraccion, tardado: segundos * (1 - fraccion), solucion: t("laCorrecta", { r: q.opciones[q.correcta] }) });
  }

  pantalla.poner(
    cabecera(), m.a.el,
    h("section", { class: "tarjeta", style: `--c:${c.color}` },
      h("div", { class: "cinta" }, h("span", { class: "cat" }, `⚡ ${titulo}`),
        botonIcono("🔊", t("escuchar"), () => v.leer(lectura(), { pausar: true }))),
      h("h2", { class: "enunciado" }, q.pregunta),
      tab?.el,
      h("p", { class: "propuesta" }, h("small", {}, t("respuestaPropuesta")), q.opciones[propuesta]),
      h("div", { class: "opciones dos" }, botonSi, botonNo),
      crono.el),
    m.micro, m.pie, m.caja);

  arrancar(pantalla, m, { bocadillo: titulo, lectura, alOir: voz, terminado, crono });
  return { respuesta: m.respuesta, despedir: m.despedir, vigente: pantalla.vigente };
}

export function pantallaReto({ partida, problema, titulo, etiqueta, segundos, cabecera, color = "#e5484d" }) {
  const pantalla = nuevaPantalla("pregunta reto");
  const m = marco(pantalla, partida);
  const [tipo, enunciado, explicacion] = problema[LANG] || problema.es;
  const chess = new Chess(problema.fen);
  let hecho = false, sel = null;
  const terminado = () => hecho;
  const crono = crearCrono(segundos, () => fin(false, true));
  const tab = diagrama(problema.fen, { alTocar: tocar });
  const solucion = () => ({ from: problema.sol[0].slice(0, 2), to: problema.sol[0].slice(2, 4) });
  const lectura = () => `${titulo}. ${enunciado} ${describir(problema.fen)} ${AJ.responderVoz ? t("ayudaJugada") : ""}`;

  function fin(bien, porTiempo = false, jugada = null) {
    if (hecho || !pantalla.vigente()) return;
    hecho = true;
    const fraccion = crono.fraccion();
    crono.parar();
    quitarOido();
    callar();
    const verSolucion = () => {
      if (!pantalla.vigente()) return;
      tab.pintar(problema.fen);
      tab.marcar(solucion().from, solucion().to, "pista");
    };
    if (jugada) tab.marcar(jugada.from, jugada.to, bien ? "bien" : "mal");
    if (!bien) setTimeout(verSolucion, jugada ? 900 : 0);
    m.entregar({ bien, porTiempo, fraccion, tardado: segundos * (1 - fraccion), solucion: t("solucion", { r: explicacion }) });
  }

  function jugar(mov) {
    if (hecho) return;
    chess.move(mov);
    // En los mates vale cualquier jugada que dé mate.
    const bien = problema.mate ? chess.isCheckmate() : problema.sol.includes(mov.from + mov.to);
    tab.pintar(chess.fen());
    SFX.paso();
    fin(bien, false, mov);
  }

  function tocar(sq) {
    if (hecho) return;
    if (sel) {
      const mov = chess.moves({ square: sel, verbose: true }).find((x) => x.to === sq && (!x.promotion || x.promotion === "q"));
      if (mov) return jugar(mov);
    }
    const p = chess.get(sq);
    sel = p && p.color === chess.turn() && sel !== sq ? sq : null;
    tab.seleccionar(sel, sel ? chess.moves({ square: sel, verbose: true }).map((x) => x.to) : []);
    SFX.toque();
  }

  const voz = (alts) => {
    if (hecho) return;
    const cmd = comando(alts);
    if (cmd === "repetir") return v.leer(lectura(), { pausar: true });
    if (cmd === "tiempo") return v.leer(t("quedan", { s: crono.quedan() }));
    if (cmd === "tablero") return v.leer(describir(problema.fen), { pausar: true });
    const r = jugadaHablada(alts, chess);
    if (r?.jugada) return jugar(r.jugada);
    v.leer(r?.ambigua ? t("jugadaAmbigua") : r?.ilegal ? t("jugadaIlegal") : t("noEntendido"));
  };
  const v = lector(pantalla, m, { alOir: voz, terminado, crono });

  pantalla.poner(
    cabecera(), m.a.el,
    h("section", { class: "tarjeta", style: `--c:${color}` },
      h("div", { class: "cinta" }, h("span", { class: "cat" }, `🧩 ${titulo}`), etiqueta && h("em", {}, etiqueta),
        botonIcono("♟", t("leerTablero"), () => v.leer(describir(problema.fen), { pausar: true })),
        botonIcono("🔊", t("escuchar"), () => v.leer(lectura(), { pausar: true }))),
      h("h2", { class: "enunciado" }, enunciado),
      h("p", { class: "turno-color" }, `${chess.turn() === "w" ? "⚪ " + t("blancas") : "⚫ " + t("negras")} · ${t("tocaPieza")}`),
      tab.el,
      crono.el),
    m.micro, m.pie, m.caja);

  arrancar(pantalla, m, { bocadillo: etiqueta || tipo, lectura, alOir: voz, terminado, crono });
  return { respuesta: m.respuesta, despedir: m.despedir, vigente: pantalla.vigente };
}
