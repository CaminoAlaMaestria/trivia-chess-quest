// Asistente «Tu avatar animal»: el dibujo se genera con Gemini, con la cuenta del
// propio jugador. El juego solo recoge la imagen ya generada y la recorta en cuadrado.
import { t } from "./textos.js";
import { h } from "./nucleo.js";

const LADO = 288;
const GEMINI = "https://gemini.google.com/app";

function lienzo(ancho, alto) {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  return c;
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

/** Recorta al centro en cuadrado y lo reduce a LADO×LADO. */
function avatar(fuente) {
  const lado = Math.min(fuente.width, fuente.height);
  const x = (fuente.width - lado) / 2, y = (fuente.height - lado) / 2;
  const c = lienzo(LADO, LADO);
  c.getContext("2d").drawImage(fuente, x, y, lado, lado, 0, 0, LADO, LADO);
  return c.toDataURL("image/jpeg", 0.9);
}

/** Solo se aceptan imágenes con la credencial C2PA de «generada por IA» (Gemini la escribe en el
 *  fichero; las fotos de cámara llevan la de «foto real» o no llevan ninguna). */
async function generada(archivo) {
  const texto = new TextDecoder("latin1").decode(new Uint8Array(await archivo.arrayBuffer()));
  return texto.includes("trainedAlgorithmicMedia");
}

/** Abre el asistente. Resuelve con el avatar (data URL), "" para quitarlo o null si se cancela. */
export function pedirDibujo({ actual = null } = {}) {
  return new Promise((resolver) => {
    const cuerpo = h("div", { class: "foto" });
    const d = h("dialog", { class: "dialogo foto-dialogo", "aria-label": t("fotoTitulo") }, cuerpo);
    const cerrar = (v) => { d.close(); d.remove(); resolver(v); };
    const poner = (...nodos) => cuerpo.replaceChildren(h("h2", {}, t("fotoTitulo")), ...nodos.filter(Boolean));
    const boton = (texto, alPulsar, clase = "") => h("button", { type: "button", class: `boton ${clase}`, onclick: alPulsar }, texto);
    const cancelar = () => boton(t("cancelar"), () => cerrar(null), "secundario");
    d.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(null); });

    function principal(aviso = "") {
      const entrada = h("input", {
        type: "file", accept: "image/*", hidden: true,
        onchange: async (e) => {
          const archivo = e.target.files[0];
          e.target.value = ""; // así se puede volver a elegir el mismo fichero
          if (!archivo) return;
          try {
            if (!await generada(archivo)) return principal(t("fotoNoIA"));
            vista(await abrirImagen(archivo));
          } catch { principal(t("fotoIlegible")); }
        },
      });
      const texto = h("textarea", { class: "foto-texto", readonly: true, rows: 5, "aria-label": t("fotoPromptTitulo") }, t("fotoPrompt"));
      const copiar = boton(`📋 ${t("fotoCopiar")}`, async () => {
        try { await navigator.clipboard.writeText(t("fotoPrompt")); }
        catch { texto.focus(); texto.select(); document.execCommand("copy"); }
        copiar.textContent = `✅ ${t("fotoCopiado")}`;
      });
      poner(
        aviso && h("p", { class: "foto-error", role: "alert" }, aviso),
        h("p", { class: "nota" }, t("fotoPasos")),
        h("a", { class: "boton", href: "img/estilo.jpg", download: "estilo-animales.jpg" }, `🎨 ${t("fotoHoja")}`),
        h("a", { class: "boton", href: GEMINI, target: "_blank", rel: "noopener" }, `✨ ${t("fotoAbrirGemini")}`),
        h("label", { class: "foto-etiqueta" }, t("fotoPromptTitulo"), texto),
        copiar,
        entrada,
        boton(`🖼 ${t("fotoElegirGenerada")}`, () => entrada.click()),
        actual && boton(t("fotoQuitar"), () => cerrar(""), "secundario"),
        cancelar());
    }

    function vista(fuente) {
      const url = avatar(fuente);
      poner(
        h("p", { class: "foto-guia" }, t("fotoListo")),
        h("img", { class: "foto-resultado", src: url, alt: t("fotoListo") }),
        boton(t("fotoUsar"), () => cerrar(url)),
        boton(t("fotoOtra"), () => principal(), "secundario"),
        cancelar());
    }

    document.body.append(d);
    d.showModal();
    principal();
  });
}
