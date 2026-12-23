// Asistente «Tu dibujo»: elegir foto, tocar los dos ojos y ver el resultado.
import { t } from "./textos.js";
import { h } from "./nucleo.js";

const LADO = 288;
// Dónde quiere la red los ojos dentro del recorte.
const OJOS = [{ x: 109.85, y: 135.5 }, { x: 177.8, y: 135.5 }];

let obrero = null, pedido = 0;
// Al cerrar el asistente se suelta el obrero: ocupa unos 200 MB que la partida no necesita.
const soltar = () => { obrero?.terminate(); obrero = null; };
function dibujar(rgba, alAvisar) {
  return new Promise((ok, mal) => {
    obrero ||= new Worker(new URL("./dibujante-worker.js", import.meta.url), { type: "module" });
    // Si algo falla se tira el obrero: el siguiente intento empieza de cero.
    const fallar = (e) => { soltar(); mal(e); };
    const id = ++pedido;
    obrero.onerror = fallar;
    obrero.onmessage = ({ data }) => {
      if (data.id !== id) return; // respuesta de una foto que ya se descartó
      if (data.fase) alAvisar(data.fase);
      else if (data.error) fallar(new Error(data.error));
      else ok(data.dibujo);
    };
    obrero.postMessage({ id, rgba, lado: LADO }, [rgba.buffer]);
  });
}

function lienzo(ancho, alto) {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  return c;
}

// Al enderezar la cara pueden asomar zonas sin foto (sobre todo si la cabeza toca el borde).
// Se rellenan llevando hacia dentro del hueco el color medio de lo que hay al lado, por capas
// de menos a más detalle: queda un fondo suave, sin huecos, rayas ni caras repetidas.
function rellenar(recorte) {
  const capas = [recorte];
  while (capas.at(-1).width > 1) {
    const menor = lienzo(Math.ceil(capas.at(-1).width / 2), Math.ceil(capas.at(-1).height / 2));
    menor.getContext("2d").drawImage(capas.at(-1), 0, 0, menor.width, menor.height);
    capas.push(menor);
  }
  for (let k = capas.length - 2; k >= 0; k--) {
    const g = capas[k].getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "destination-over"; // solo pinta por detrás de lo que ya hay
    for (let i = 0; i < 6; i++) g.drawImage(capas[k + 1], 0, 0, capas[k].width, capas[k].height);
    g.globalCompositeOperation = "source-over";
  }
}

// La foto con los bordes difuminados, para que no se note dónde acaba.
function fundida(foto) {
  const W = foto.width, H = foto.height, borde = Math.min(W, H) * 0.05;
  const c = lienzo(W, H), g = c.getContext("2d");
  g.drawImage(foto, 0, 0);
  g.globalCompositeOperation = "destination-in";
  for (const [x1, y1, largo] of [[W, 0, W], [0, H, H]]) {
    const degradado = g.createLinearGradient(0, 0, x1, y1);
    degradado.addColorStop(0, "transparent");
    degradado.addColorStop(borde / largo, "#000");
    degradado.addColorStop(1 - borde / largo, "#000");
    degradado.addColorStop(1, "transparent");
    g.fillStyle = degradado;
    g.fillRect(0, 0, W, H);
  }
  return c;
}

/** Gira, escala y centra la foto para que los dos ojos caigan donde los espera la red. */
export function alinear(fuente, [p, q]) {
  const [a, b] = p.x <= q.x ? [p, q] : [q, p];
  const [izq, der] = OJOS;
  const escala = Math.hypot(der.x - izq.x, der.y - izq.y) / Math.hypot(b.x - a.x, b.y - a.y);
  const giro = Math.atan2(der.y - izq.y, der.x - izq.x) - Math.atan2(b.y - a.y, b.x - a.x);
  let origen = fuente, k = 1;
  while (escala / k < 0.5) { // reducir por mitades evita el dentado en fotos grandes
    const menor = lienzo(Math.ceil(origen.width / 2), Math.ceil(origen.height / 2));
    menor.getContext("2d").drawImage(origen, 0, 0, menor.width, menor.height);
    origen = menor;
    k /= 2;
  }
  const recorte = lienzo(LADO, LADO);
  const g = recorte.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.translate(izq.x, izq.y);
  g.rotate(giro);
  g.scale(escala / k, escala / k);
  g.translate(-a.x * k, -a.y * k);
  g.drawImage(fundida(origen), 0, 0);
  rellenar(recorte);
  return recorte;
}

async function abrirImagen(archivo) {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode(); // respeta la orientación con la que se hizo la foto
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = lienzo(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

/** Abre el asistente. Resuelve con el dibujo (data URL), "" para quitarlo o null si se cancela. */
export function pedirDibujo({ actual = null } = {}) {
  return new Promise((resolver) => {
    const cuerpo = h("div", { class: "foto" });
    const d = h("dialog", { class: "dialogo foto-dialogo", "aria-label": t("fotoTitulo") }, cuerpo);
    let paso = 0;
    const cerrar = (v) => { paso++; soltar(); d.close(); d.remove(); resolver(v); };
    const poner = (...nodos) => { paso++; cuerpo.replaceChildren(h("h2", {}, t("fotoTitulo")), ...nodos.filter(Boolean)); };
    const boton = (texto, alPulsar, clase = "") => h("button", { type: "button", class: `boton ${clase}`, onclick: alPulsar }, texto);
    const cancelar = () => boton(t("cancelar"), () => cerrar(null), "secundario");
    d.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(null); });

    function elegir(aviso = "") {
      const entrada = (capture) => h("input", {
        type: "file", accept: "image/*", capture, hidden: true,
        onchange: async (e) => {
          const archivo = e.target.files[0];
          if (!archivo) return;
          try { marcar(await abrirImagen(archivo)); } catch { elegir(t("fotoIlegible")); }
        },
      });
      const camara = entrada("user"), galeria = entrada(null);
      poner(
        aviso && h("p", { class: "foto-error", role: "alert" }, aviso),
        h("p", { class: "nota" }, t("fotoPrivada")),
        camara, galeria,
        boton(`📷 ${t("fotoCamara")}`, () => camara.click()),
        boton(`🖼 ${t("fotoGaleria")}`, () => galeria.click()),
        actual && boton(t("fotoQuitar"), () => cerrar(""), "secundario"),
        cancelar());
    }

    function marcar(fuente, aviso = "") {
      const foto = lienzo(fuente.width, fuente.height);
      foto.className = "foto-lienzo";
      const g = foto.getContext("2d");
      g.drawImage(fuente, 0, 0);
      const ojos = [];
      const guia = h("p", { class: "foto-guia", role: "status" }, t("fotoOjo1"));
      foto.addEventListener("pointerdown", (e) => {
        if (ojos.length >= 2) return;
        const r = foto.getBoundingClientRect();
        const ojo = { x: (e.clientX - r.left) * (fuente.width / r.width), y: (e.clientY - r.top) * (fuente.height / r.height) };
        if (ojos.length && Math.hypot(ojo.x - ojos[0].x, ojo.y - ojos[0].y) < 14 * (fuente.width / r.width)) return; // el mismo ojo dos veces
        ojos.push(ojo);
        const radio = 7 * (fuente.width / r.width);
        g.beginPath();
        g.arc(ojo.x, ojo.y, radio, 0, Math.PI * 2);
        g.fillStyle = "#ffd400";
        g.fill();
        g.lineWidth = radio / 3;
        g.strokeStyle = "#241a46";
        g.stroke();
        if (ojos.length === 1) guia.textContent = t("fotoOjo2");
        else convertir(fuente, ojos);
      });
      poner(aviso && h("p", { class: "foto-error", role: "alert" }, aviso), guia, foto, boton(t("fotoOtra"), () => elegir(), "secundario"), cancelar());
    }

    async function convertir(fuente, ojos) {
      const recorte = alinear(fuente, ojos);
      const estado = h("p", { class: "foto-guia", role: "status" }, t("fotoDibujando"));
      poner(h("div", { class: "foto-espera", "aria-hidden": "true" }, "🎨"), estado, cancelar());
      const mio = paso;
      try {
        const pixeles = await dibujar(recorte.getContext("2d").getImageData(0, 0, LADO, LADO).data, (fase) => { estado.textContent = t(fase); });
        if (mio !== paso) return;
        const c = lienzo(LADO, LADO);
        c.getContext("2d").putImageData(new ImageData(pixeles, LADO, LADO), 0, 0);
        const url = c.toDataURL("image/jpeg", 0.9);
        poner(
          h("p", { class: "foto-guia" }, t("fotoListo")),
          h("img", { class: "foto-resultado", src: url, alt: t("fotoListo") }),
          boton(t("fotoUsar"), () => cerrar(url)),
          boton(t("fotoRepetir"), () => marcar(fuente), "secundario"),
          boton(t("fotoOtra"), () => elegir(), "secundario"));
      } catch {
        if (mio === paso) marcar(fuente, t("fotoError"));
      }
    }

    document.body.append(d);
    d.showModal();
    elegir();
  });
}
