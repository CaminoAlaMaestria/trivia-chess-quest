// Convierte la cara de una foto en dibujo, dentro del propio móvil: la imagen no sale del aparato.
// Red: DCT-Net «3D» (Alibaba DAMO Academy, licencia Apache 2.0), pasada a ONNX.
// Motor: ONNX Runtime Web (Microsoft, licencia MIT).
import * as ort from "../vendor/ort/ort.wasm.bundle.min.js";

ort.env.wasm.numThreads = 1;

// El motor y la red (unos 20 MB) se guardan en el móvil: el servidor no dice que se puedan reutilizar.
const ALMACEN = "dibujante-1"; // subir el número si cambia cualquiera de los dos ficheros
async function bajar(ruta) {
  const url = new URL(ruta, import.meta.url).href;
  const almacen = await self.caches?.open(ALMACEN).catch(() => null);
  const guardado = await almacen?.match(url);
  if (guardado) return guardado.arrayBuffer();
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const datos = await r.arrayBuffer();
  // Se guarda una copia ya leída: pasarle la descarga a medias a la caché falla en algunos casos.
  await almacen?.put(url, new Response(datos)).catch(() => {});
  return datos;
}

let sesion = null;
const cargar = () => (sesion ||= (async () => {
  const [motor, red] = await Promise.all([bajar("../vendor/ort/ort-wasm-simd-threaded.wasm"), bajar("../modelos/dibujante-3d.onnx")]);
  ort.env.wasm.wasmBinary = motor;
  return ort.InferenceSession.create(new Uint8Array(red), { executionProviders: ["wasm"] });
})());

// rgba: recorte cuadrado de la cara, con los ojos ya en su sitio. La red trabaja en orden azul-verde-rojo.
onmessage = async ({ data: { id, rgba, lado } }) => {
  try {
    postMessage({ id, fase: "fotoDescargando" });
    const red = await cargar();
    postMessage({ id, fase: "fotoDibujando" });
    const n = lado * lado, x = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      x[i * 3] = rgba[i * 4 + 2];
      x[i * 3 + 1] = rgba[i * 4 + 1];
      x[i * 3 + 2] = rgba[i * 4];
    }
    const salida = (await red.run({ [red.inputNames[0]]: new ort.Tensor("float32", x, [lado, lado, 3]) }))[red.outputNames[0]].data;
    const dibujo = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) {
      dibujo[i * 4] = salida[i * 3 + 2];
      dibujo[i * 4 + 1] = salida[i * 3 + 1];
      dibujo[i * 4 + 2] = salida[i * 3];
      dibujo[i * 4 + 3] = 255;
    }
    postMessage({ id, dibujo }, [dibujo.buffer]);
  } catch (e) {
    postMessage({ id, error: String(e?.message || e) });
  }
};
