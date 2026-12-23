// Fondo animado del tablero: cintas de luz lentas, al estilo de los fondos clásicos de Windows.
// Se dibuja en un lienzo dentro de #fondo y solo trabaja mientras está a la vista.
const CINTAS = [
  // y: altura en la pantalla, amp: cuánto ondea, vel: ritmo, rgb: color
  { y: 0.13, amp: 0.09, vel: 1.0, fase: 0.0, rgb: "90,190,255" },
  { y: 0.52, amp: 0.17, vel: 0.7, fase: 2.1, rgb: "140,115,255" },
  { y: 0.84, amp: 0.10, vel: 0.85, fase: 4.4, rgb: "60,220,200" },
];
const HILOS = 30;

const fondo = document.getElementById("fondo");
const quieto = matchMedia("(prefers-reduced-motion: reduce)");
let lienzo = null, cuadro = 0, ultimo = 0;

function dibujar(seg) {
  const an = fondo.clientWidth, al = fondo.clientHeight;
  const k = Math.min(2, window.devicePixelRatio || 1);
  if (lienzo.width !== Math.round(an * k) || lienzo.height !== Math.round(al * k)) {
    lienzo.width = Math.round(an * k);
    lienzo.height = Math.round(al * k);
  }
  const c = lienzo.getContext("2d");
  if (!c) return;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.globalCompositeOperation = "source-over";
  const cielo = c.createLinearGradient(0, 0, 0, al);
  cielo.addColorStop(0, "#0a1442");
  cielo.addColorStop(0.45, "#17317a");
  cielo.addColorStop(1, "#0a0f35");
  c.fillStyle = cielo;
  c.fillRect(0, 0, an, al);
  // Luz fija detrás del tablero: la mirada se queda en el centro.
  const luz = c.createRadialGradient(an / 2, al * 0.42, 0, an / 2, al * 0.42, Math.max(an, al) * 0.5);
  luz.addColorStop(0, "rgba(90,130,255,.3)");
  luz.addColorStop(1, "rgba(90,130,255,0)");
  c.fillStyle = luz;
  c.fillRect(0, 0, an, al);

  c.globalCompositeOperation = "lighter";
  c.lineWidth = 1.3;
  for (const cinta of CINTAS) {
    for (let i = 0; i < HILOS; i++) {
      const y = (n) => al * (cinta.y + cinta.amp *
        Math.sin(seg * cinta.vel * (0.17 + n * 0.04) + cinta.fase + n * 1.9 + i * (0.035 + n * 0.012)));
      c.strokeStyle = `rgba(${cinta.rgb},${(0.02 + 0.1 * Math.sin((Math.PI * (i + 0.5)) / HILOS)).toFixed(3)})`;
      c.beginPath();
      c.moveTo(-20, y(0));
      c.bezierCurveTo(an * 0.3, y(1), an * 0.7, y(2), an + 20, y(3));
      c.stroke();
    }
  }
}

function paso(ms) {
  cuadro = requestAnimationFrame(paso);
  if (ms - ultimo < 32) return; // unas 30 imágenes por segundo bastan y gastan menos batería
  ultimo = ms;
  dibujar(ms / 1000);
}

export function ondas(encender) {
  cancelAnimationFrame(cuadro);
  if (!encender) {
    lienzo?.remove();
    lienzo = null;
    return;
  }
  if (!lienzo) {
    lienzo = document.createElement("canvas");
    fondo.append(lienzo);
  }
  dibujar(performance.now() / 1000);
  if (!quieto.matches) cuadro = requestAnimationFrame(paso);
}

addEventListener("resize", () => lienzo && dibujar(performance.now() / 1000));
