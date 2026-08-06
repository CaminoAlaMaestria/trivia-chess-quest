// Valida el banco de preguntas y rota el orden diariamente.
// Se ejecuta desde GitHub Actions a las 21:00 (Europe/Madrid).
import { readFileSync, writeFileSync } from "node:fs";

const RUTA = "data/preguntas.json";
const CATS = ["historia", "historicos", "actuales", "reglas", "teoria", "problemas"];
const NIVELES = ["iniciacion", "avanzado"];

const banco = JSON.parse(readFileSync(RUTA, "utf8"));
const preguntas = banco.preguntas ?? [];

const errores = [];
preguntas.forEach((q, i) => {
  if (!CATS.includes(q.categoria)) errores.push(`#${i} categoría inválida: ${q.categoria}`);
  if (!NIVELES.includes(q.nivel)) errores.push(`#${i} nivel inválido: ${q.nivel}`);
  if (!q.pregunta || typeof q.pregunta !== "string") errores.push(`#${i} pregunta vacía`);
  if (!Array.isArray(q.opciones) || q.opciones.length < 3) errores.push(`#${i} faltan opciones`);
  if (typeof q.correcta !== "number" || !q.opciones?.[q.correcta]) errores.push(`#${i} respuesta correcta inválida`);
});

const textos = new Set();
for (const q of preguntas) {
  if (textos.has(q.pregunta)) errores.push(`duplicada: ${q.pregunta}`);
  textos.add(q.pregunta);
}

if (errores.length) {
  console.error("Errores de validación:\n" + errores.join("\n"));
  process.exit(1);
}
if (preguntas.length < 100) {
  console.error(`El banco debe tener 100+ preguntas (actual: ${preguntas.length})`);
  process.exit(1);
}

// Rotación determinista por día: cambia el orden de aparición sin perder preguntas.
const dia = Number(new Date().toISOString().slice(0, 10).replaceAll("-", "")) % preguntas.length;
banco.preguntas = [...preguntas.slice(dia), ...preguntas.slice(0, dia)];
banco.actualizado = new Date().toISOString();
banco.total = preguntas.length;

writeFileSync(RUTA, JSON.stringify(banco, null, 1) + "\n", "utf8");
console.log(`OK · ${preguntas.length} preguntas validadas y rotadas (offset ${dia}).`);
