// Tablero en anillo con radios, visto en perspectiva (SVG), y ruleta de categorías.
import { CATS, ANIMALES, t } from "./textos.js";
import { ANILLO, catDeCasilla, catDeRadio, esSede, nombre } from "./juego.js";
import { figura as personaje } from "./animales.js";

const NS = "http://www.w3.org/2000/svg";
const TH = (46 * Math.PI) / 180;
const COS = Math.cos(TH), SIN = Math.sin(TH), D = 1700;
const PASO = (Math.PI * 2) / ANILLO;
const R_ANILLO = 418, R_INT = 352, R_HUB = 112;
const LARGO = (R_INT - R_HUB) / 4;

/** (x, y) sobre el tablero, z hacia arriba -> pantalla. */
function proy(x, y, z = 0) {
  const s = D / (D - (y * SIN + z * COS));
  return [x * s, (y * COS - z * SIN) * s, s];
}
const pts = (lista, z = 0) => lista.map(([x, y]) => proy(x, y, z).slice(0, 2).map((n) => n.toFixed(1)).join(",")).join(" ");
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const circulo = (r, n = 90) => Array.from({ length: n }, (_, i) => polar(r, (i / n) * Math.PI * 2));
const arco = (r, a0, a1, n = 5) => Array.from({ length: n }, (_, i) => polar(r, a0 + ((a1 - a0) * i) / (n - 1)));

const anguloCasilla = (i) => -Math.PI / 2 + (i + 0.5) * PASO;
const anguloSector = (s) => anguloCasilla(s * 7);

/** Centro (x, y) de la posición de una ficha. */
export function lugar(j) {
  if (j.fase === "centro") return [0, 0];
  if (j.fase === "radio" && j.paso > 0) return polar(R_INT - (j.paso - 0.5) * LARGO, anguloSector(j.sector));
  return polar(R_ANILLO, anguloCasilla(j.fase === "radio" ? j.sector * 7 : j.pos));
}

function el(tipo, attrs = {}, padre) {
  const n = document.createElementNS(NS, tipo);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  padre?.appendChild(n);
  return n;
}
function mezclar(hex, con, k) {
  const a = hex.match(/\w\w/g).map((x) => parseInt(x, 16));
  const b = con.match(/\w\w/g).map((x) => parseInt(x, 16));
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join("");
}

function losa(svg, poligono, color, z = 16) {
  const g = el("g", {}, svg);
  el("polygon", { points: pts(poligono, 0), fill: mezclar(color, "#1a1030", 0.55) }, g);
  el("polygon", { points: pts(poligono, z / 2), fill: mezclar(color, "#1a1030", 0.4) }, g);
  el("polygon", { points: pts(poligono, z), fill: color, stroke: mezclar(color, "#ffffff", 0.45), "stroke-width": 2.5 }, g);
  return g;
}

export function crearTablero(partida) {
  const svg = el("svg", { viewBox: "-540 -372 1080 830", class: "tablero", "aria-hidden": "true" }); // el turno lo cuenta la presentadora
  const defs = el("defs", {}, svg);
  const madera = el("radialGradient", { id: "madera", cx: "0.5", cy: "0.45", r: "0.6" }, defs);
  el("stop", { offset: "0", "stop-color": "#f4d7a1" }, madera);
  el("stop", { offset: "1", "stop-color": "#b9783e" }, madera);

  // Mesa: canto, superficie y aro dorado
  el("ellipse", { cx: 0, cy: 90, rx: 530, ry: 372, fill: "#000", opacity: 0.3 }, svg);
  for (let z = -44; z <= -4; z += 8) el("polygon", { points: pts(circulo(500), z), fill: z < -30 ? "#4a2a18" : "#6e4024" }, svg);
  el("polygon", { points: pts(circulo(500)), fill: "url(#madera)" }, svg);
  el("polygon", { points: pts(circulo(491)), fill: "none", stroke: "#ffd97a", "stroke-width": 5 }, svg);

  // Sectores interiores, teñidos con el color de su sede
  CATS.forEach((c, s) => {
    const a = anguloSector(s), semi = Math.PI / 6;
    el("polygon", { points: pts([[0, 0], ...arco(R_INT - 8, a - semi, a + semi, 12)]), fill: c.color, opacity: 0.2 }, svg);
  });

  // Losas, de atrás hacia delante
  const losas = [];
  for (let i = 0; i < ANILLO; i++) {
    const c = catDeCasilla(i), sede = esSede(i);
    const a0 = -Math.PI / 2 + i * PASO + PASO * 0.06, a1 = -Math.PI / 2 + (i + 1) * PASO - PASO * 0.06;
    const r0 = sede ? 354 : 372, r1 = sede ? 482 : 464;
    const centro = polar(R_ANILLO, anguloCasilla(i));
    losas.push({ clave: `r${i}`, pol: [...arco(r1, a0, a1), ...arco(r0, a1, a0)], color: c.color, z: sede ? 26 : 16, centro, y: centro[1] });
  }
  CATS.forEach((_, s) => {
    const a = anguloSector(s), u = [Math.cos(a), Math.sin(a)], v = [-Math.sin(a), Math.cos(a)];
    for (let k = 1; k <= 4; k++) {
      const fuera = R_INT - (k - 1) * LARGO - 5, dentro = R_INT - k * LARGO + 5, w = 37;
      const p = (r, d) => [u[0] * r + v[0] * d, u[1] * r + v[1] * d];
      const centro = p((fuera + dentro) / 2, 0);
      losas.push({ clave: `s${s}k${k}`, pol: [p(fuera, -w), p(fuera, w), p(dentro, w), p(dentro, -w)], color: catDeRadio(k).color, z: 14, centro, y: centro[1] });
    }
  });
  losas.sort((a, b) => a.y - b.y);
  const capaLosas = el("g", {}, svg);
  losas.forEach((l) => losa(capaLosas, l.pol, l.color, l.z));

  // Centro hexagonal
  const hex = Array.from({ length: 6 }, (_, k) => polar(R_HUB, -Math.PI / 2 + PASO / 2 + (k * Math.PI) / 3 + Math.PI / 6));
  losa(svg, hex, "#2b2a63", 30);
  el("polygon", { points: pts(hex.map(([x, y]) => [x * 0.72, y * 0.72]), 31), fill: "none", stroke: "#ffd97a", "stroke-width": 4 }, svg);
  {
    const [x, y, s] = proy(0, 0, 30);
    const rey = el("image", { href: "piezas/cburnett/wK.svg", width: 100 * s, height: 100 * s, x: x - 50 * s, y: y - 58 * s, opacity: 0.95 }, svg);
    rey.style.filter = "drop-shadow(0 4px 6px rgba(0,0,0,.5))";
  }

  // Marcas de acierto/fallo
  const capaMarcas = el("g", {}, svg);
  const marcas = () => {
    capaMarcas.textContent = "";
    for (const l of losas) {
      const v = partida.marcas[l.clave];
      if (v === undefined) continue;
      const [x, y, s] = proy(l.centro[0], l.centro[1], l.z + 1);
      el("circle", { cx: x, cy: y, r: 17 * s, fill: v ? "#14803c" : "#a11d2b", stroke: "#fff", "stroke-width": 2.5 }, capaMarcas);
      el("text", { x, y: y + 8 * s, "text-anchor": "middle", "font-size": 23 * s, "font-weight": 800, fill: "#fff" }, capaMarcas).textContent = v ? "✓" : "✗";
    }
  };

  // Insignias flotantes sobre las sedes (valen doble)
  const capaSedes = el("g", { class: "sedes" }, svg);
  [...CATS.keys()].map((s) => ({ s, p: polar(462, anguloSector(s)) })).sort((a, b) => a.p[1] - b.p[1]).forEach(({ s, p }) => {
    const [x, y, k] = proy(p[0], p[1], 92);
    const g = el("g", { transform: `translate(${x} ${y}) scale(${k})` }, capaSedes);
    const f = el("g", { class: "flota" }, g);
    f.style.animationDelay = `${s * -0.37}s`;
    el("circle", { r: 31, fill: CATS[s].color, stroke: "#fff", "stroke-width": 4 }, f);
    el("text", { y: 11, "text-anchor": "middle", "font-size": 31 }, f).textContent = CATS[s].icono;
    el("rect", { x: 14, y: -44, width: 46, height: 27, rx: 13, fill: "#fff" }, f);
    el("text", { x: 37, y: -24, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#2b1b4d" }, f).textContent = "×2";
  });

  // Fichas
  const capaFichas = el("g", {}, svg);
  const fichas = partida.jugadores.map((j) => {
    const g = el("g", { class: "ficha" }, capaFichas);
    el("ellipse", { rx: 40, ry: 24, fill: j.color, stroke: "#fff", "stroke-width": 5 }, g);
    const cuerpo = el("g", { class: "cuerpo" }, g);
    const figura = personaje(j);
    for (const [k, v] of Object.entries({ x: -62, y: -122, width: 124, height: 130 })) figura.setAttribute(k, v);
    cuerpo.append(figura);
    el("title", {}, g).textContent = nombre(j);
    return g;
  });

  function colocar() {
    const grupos = new Map();
    partida.jugadores.forEach((j) => {
      const k = lugar(j).map(Math.round).join();
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(j);
    });
    const orden = [];
    for (const grupo of grupos.values()) {
      grupo.sort((a, b) => (a.i === partida.turno) - (b.i === partida.turno));
      grupo.forEach((j, n) => {
        const [x, y] = lugar(j);
        const dx = grupo.length > 1 ? (n - (grupo.length - 1) / 2) * Math.min(62, 190 / grupo.length) : 0;
        const [sx, sy, s] = proy(x + dx, y, j.fase === "centro" ? 34 : 24);
        const escala = s * (j.i === partida.turno ? 1.08 : 0.86);
        fichas[j.i].style.transform = `translate(${sx}px, ${sy}px) scale(${escala})`;
        fichas[j.i].classList.toggle("activa", j.i === partida.turno);
        orden.push({ j, y: sy + (j.i === partida.turno ? 1 : 0) });
      });
    }
    // La ficha más cercana se pinta encima (solo se reordena si hace falta, para no cortar la animación).
    orden.sort((a, b) => a.y - b.y).forEach(({ j }, n) => {
      if (capaFichas.children[n] !== fichas[j.i]) capaFichas.insertBefore(fichas[j.i], capaFichas.children[n] || null);
    });
  }
  colocar();
  marcas();
  return {
    el: svg,
    colocar,
    marcas,
    saltar(i) {
      const c = fichas[i].querySelector(".cuerpo");
      c.classList.remove("salto");
      void c.getBoundingClientRect();
      c.classList.add("salto");
    },
  };
}

/** Ruleta de seis colores. girar(indice) resuelve cuando se detiene. */
export function crearRuleta() {
  const cont = document.createElement("div");
  cont.className = "ruleta";
  const svg = el("svg", { viewBox: "-110 -118 220 228", "aria-hidden": "true" });
  const disco = el("g", { class: "disco" }, svg);
  el("circle", { r: 108, fill: "#ffd97a" }, disco);
  CATS.forEach((c, i) => {
    const a0 = -Math.PI / 2 + (i * Math.PI) / 3, a1 = a0 + Math.PI / 3;
    const [x0, y0] = polar(100, a0), [x1, y1] = polar(100, a1);
    el("path", { d: `M0 0L${x0} ${y0}A100 100 0 0 1 ${x1} ${y1}Z`, fill: c.color, stroke: "#fff", "stroke-width": 2 }, disco);
    const [tx, ty] = polar(66, (a0 + a1) / 2);
    el("text", { x: tx, y: ty + 11, "text-anchor": "middle", "font-size": 31 }, disco).textContent = c.icono;
  });
  el("circle", { r: 24, fill: "#2b2a63", stroke: "#ffd97a", "stroke-width": 5 }, svg);
  el("path", { d: "M-13 -116L13 -116L0 -88Z", fill: "#fff", stroke: "#2b2a63", "stroke-width": 4 }, svg);
  cont.appendChild(svg);
  const rotulo = document.createElement("div");
  rotulo.className = "ruleta-rotulo";
  cont.appendChild(rotulo);
  let angulo = 0;
  return {
    el: cont,
    girar(indice, alTic = () => {}) {
      const destino = 360 - (indice * 60 + 30) + (Math.random() * 30 - 15);
      angulo += 1440 + ((destino - (angulo % 360) + 360) % 360);
      rotulo.textContent = "";
      cont.classList.add("visible");
      disco.style.transform = `rotate(${angulo}deg)`;
      let n = 0;
      const tic = () => { if (n++ < 14) { alTic(); setTimeout(tic, 45 + n * n * 0.9); } };
      tic();
      return new Promise((ok) => setTimeout(() => { rotulo.textContent = CATS[indice][document.documentElement.lang] || CATS[indice].es; rotulo.style.background = CATS[indice].color; ok(); }, 1900));
    },
    ocultar() { cont.classList.remove("visible"); },
  };
}

/** Quesera de un jugador. */
export function quesera(quesitos, tam = 40) {
  const svg = el("svg", { viewBox: "-22 -22 44 44", width: tam, height: tam, role: "img", "aria-label": `${quesitos.size}/6` });
  el("circle", { r: 21, fill: "#fff" }, svg);
  CATS.forEach((c, i) => {
    const a0 = -Math.PI / 2 + (i * Math.PI) / 3, a1 = a0 + Math.PI / 3;
    const [x0, y0] = polar(18.5, a0), [x1, y1] = polar(18.5, a1);
    el("path", { d: `M0 0L${x0} ${y0}A18.5 18.5 0 0 1 ${x1} ${y1}Z`, fill: quesitos.has(c.id) ? c.color : "#dcd6ea", stroke: "#fff", "stroke-width": 1.6 }, svg);
  });
  return svg;
}
