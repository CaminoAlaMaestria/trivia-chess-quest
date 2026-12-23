// Preferencias y vitrina (la vitrina usa la misma clave que la versión anterior).
const CLAVE = "tcm.ajustes.v1";
const VKEY = "trivialAjedrez.vitrina.v1";

const porDefecto = {
  vozPresentadora: true, leerPreguntas: false, responderVoz: false, velocidad: 1,
  sonido: true, relampago: true, piezas: "cburnett", tapete: "ondas", nivel: "iniciacion", numJug: 1,
  conBots: true, perfiles: [], club: "",
};

function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
function escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

export const AJ = { ...porDefecto, ...(leer(CLAVE) || {}) };

export function guardar() { escribir(CLAVE, AJ); }

export const vitrina = () => leer(VKEY) || {};
export function darTrofeo(nivelId) {
  const v = vitrina();
  v[nivelId] = (v[nivelId] || 0) + 1;
  escribir(VKEY, v);
}
export const vaciarVitrina = () => escribir(VKEY, {});
