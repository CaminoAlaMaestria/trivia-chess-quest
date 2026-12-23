// Los concursantes en movimiento: dibujo base, ojos cerrados y la pose propia de cada animal.
// Los ritmos y gestos de cada uno están en css/estilo.css (apartado «concursantes»).

// w×h: tamaño del dibujo base. a: sitio de la pose de gesto en esas mismas coordenadas
// (lo calcula arte/hacer_sprites.py).
const POSES = {
  zorro: { w: 306, h: 360, a: [-11, 62, 325, 298] },
  buho: { w: 380, h: 360, a: [-159, -37, 698, 395] },
  gato: { w: 284, h: 360, a: [-3, 0, 287, 360] },
  conejo: { w: 254, h: 360, a: [3, 0, 273, 360] },
  oso: { w: 390, h: 360, a: [0, -17, 390, 377] },
  pinguino: { w: 387, h: 360, a: [-4, 0, 395, 359] },
};

function svg(tag, attrs, dentroDe) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  dentroDe?.appendChild(n);
  return n;
}

/**
 * Un concursante animado. Ocupa el hueco que le dé el CSS (como una imagen «contain» pegada abajo).
 * Con gestos: false solo respira y parpadea (para listas apretadas).
 */
export function bicho(id, { titulo = "", gestos = true } = {}) {
  const p = POSES[id];
  const caja = svg("svg", { class: `bicho b-${id}${gestos ? " gestos" : ""}`, viewBox: `0 0 ${p.w} ${p.h}`, preserveAspectRatio: "xMidYMax meet" });
  if (titulo) { caja.setAttribute("role", "img"); caja.setAttribute("aria-label", titulo); }
  else caja.setAttribute("aria-hidden", "true");
  // cada uno empieza en un momento distinto para que no se muevan a la vez
  caja.style.setProperty("--d", `${(-Math.random() * 40).toFixed(2)}s`);
  const aire = svg("g", { class: "aire" }, caja);
  const reposo = svg("g", { class: "reposo" }, aire);
  svg("image", { href: `img/${id}.webp`, width: p.w, height: p.h }, reposo);
  svg("image", { class: "parpado", href: `img/${id}-parpado.webp`, width: p.w, height: p.h }, reposo);
  if (gestos) {
    const [x, y, width, height] = p.a;
    svg("image", { class: "accion", href: `img/${id}-accion.webp`, x, y, width, height }, aire);
  }
  return caja;
}

let medallas = 0;
/** El personaje de un jugador: su animal o, si puso una foto, su dibujo en una medalla con el animal de mascota. */
export function figura(j, { titulo = "", gestos = true } = {}) {
  if (!j.foto) return bicho(j.animal, { titulo, gestos });
  const caja = svg("svg", { class: "bicho medalla", viewBox: "0 0 100 100", preserveAspectRatio: "xMidYMax meet" });
  if (titulo) { caja.setAttribute("role", "img"); caja.setAttribute("aria-label", titulo); }
  else caja.setAttribute("aria-hidden", "true");
  caja.style.setProperty("--d", `${(-Math.random() * 40).toFixed(2)}s`);
  const recorte = `medalla-${++medallas}`;
  svg("circle", { cx: 50, cy: 50, r: 45 }, svg("clipPath", { id: recorte }, caja));
  const aire = svg("g", { class: "aire" }, caja);
  svg("circle", { cx: 50, cy: 50, r: 46, fill: "#fff" }, aire);
  svg("image", { href: j.foto, x: 5, y: 5, width: 90, height: 90, "clip-path": `url(#${recorte})` }, aire);
  svg("circle", { cx: 50, cy: 50, r: 45.5, fill: "none", stroke: j.color, "stroke-width": 7 }, aire);
  const mascota = bicho(j.animal, { gestos: false });
  for (const [k, v] of Object.entries({ x: 60, y: 56, width: 42, height: 44 })) mascota.setAttribute(k, v);
  aire.append(mascota);
  return caja;
}
