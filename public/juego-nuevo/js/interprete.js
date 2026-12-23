// Entiende lo que dice el jugador y convierte la notación de ajedrez a palabras.

export const normalizar = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9ñ]+/g, " ").trim();

const PIEZAS = {
  es: { R: "rey", D: "dama", T: "torre", A: "alfil", C: "caballo" },
  en: { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight" },
};

function romano(r) {
  const v = { I: 1, V: 5, X: 10 };
  let n = 0;
  for (let i = 0; i < r.length; i++) n += v[r[i]] < (v[r[i + 1]] || 0) ? -v[r[i]] : v[r[i]];
  return String(n);
}

/** "3.Cxg5+" -> "3, caballo por g 5 jaque"; "siglo XV" -> "siglo 15". */
export function notacionHablada(texto, lang) {
  const piezas = PIEZAS[lang] || PIEZAS.es;
  const letras = Object.keys(piezas).join("");
  const es = lang !== "en";
  const jugada = new RegExp(
    `(?<![\\p{L}\\d])(O-O-O|O-O|0-0-0|0-0|[${letras}]?[a-h]?[1-8]?x?[a-h][1-8](?:=[${letras}])?)(\\+\\+|\\+|#)?[!?]*(?![\\p{L}\\d])`, "gu");
  return String(texto)
    .replace(/\b(siglo|century)\s+([IVX]+)\b/gi, (_, s, r) => `${s} ${romano(r.toUpperCase())}`)
    .replace(/\b([IVX]{2,})\b/g, (_, r) => romano(r))
    .replace(/(\d+)\s*\.(\.\.)?\s*(?=(?:O-O|0-0|[RDTACKQBN]?[a-h]?[1-8]?x?[a-h][1-8]))/g, "$1, ")
    .replace(jugada, (_, mov, fin) => {
      let s;
      if (/^(O-O-O|0-0-0)$/.test(mov)) s = es ? "enroque largo" : "long castle";
      else if (/^(O-O|0-0)$/.test(mov)) s = es ? "enroque corto" : "short castle";
      else {
        const pieza = letras.includes(mov[0]) ? piezas[mov[0]] + " " : "";
        const resto = (pieza ? mov.slice(1) : mov)
          .replace("x", es ? " por " : " takes ")
          .replace(/=(.)/, (m, p) => (es ? " corona " : " promotes to ") + (piezas[p] || p))
          .replace(/([a-h])([1-8])/g, "$1 $2");
        s = (pieza + resto).replace(/ +/g, " ");
      }
      if (fin === "#" || fin === "++") s += es ? " jaque mate" : " checkmate";
      else if (fin === "+") s += es ? " jaque" : " check";
      return s;
    });
}

const NUMEROS = {
  uno: 1, una: 1, primero: 1, primera: 1, dos: 2, segundo: 2, segunda: 2, tres: 3, tercero: 3, tercera: 3,
  cuatro: 4, cuarto: 4, cuarta: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, quince: 15,
  one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, six: 6, seven: 7, eight: 8,
};
const conNumeros = (s) => s.split(" ").map((w) => (w in NUMEROS ? String(NUMEROS[w]) : w)).join(" ");

export function comando(alts) {
  for (const a of alts) {
    const s = normalizar(a);
    if (/\b(repetir|repite|repitela|otra vez|repeat|again)\b/.test(s)) return "repetir";
    if (/\b(cuanto (queda|tiempo)|tiempo|time)\b/.test(s)) return "tiempo";
    if (/\b(leer|lee|read)\b.*\b(tablero|posicion|board|position)\b|^(el )?(tablero|posicion)$/.test(s)) return "tablero";
    if (/\b(gira|girar|girala|tira|tirar|ruleta|spin|roll)\b/.test(s)) return "girar";
    if (/\b(continuar|continua|seguir|sigue|siguiente|vale|adelante|continue|next|skip|saltar)\b/.test(s)) return "continuar";
    if (/\b(empezar|empieza|comenzar|jugar|start|play)\b/.test(s)) return "empezar";
  }
  return null;
}

export function numeroJugadores(alts) {
  for (const a of alts) {
    const s = conNumeros(normalizar(a));
    const m = s.match(/\b([1-6])\b ?(jugador|jugadores|concursante|concursantes|player|players|contestants?)/);
    if (m) return +m[1];
  }
  return null;
}

export function nivelHablado(alts) {
  const mapa = [
    [/inicia|beginner/, "iniciacion"], [/basico (1|uno)|basic (1|one)/, "basico1"], [/basico (2|dos)|basic (2|two)/, "basico2"],
    [/\bmedio\b|intermediate/, "medio"], [/avanzado|advanced/, "avanzado"], [/experto|expert/, "experto"],
  ];
  for (const a of alts) {
    const s = conNumeros(normalizar(a));
    for (const [re, id] of mapa) if (re.test(s)) return id;
  }
  return null;
}

export function siNo(alts) {
  for (const a of alts) {
    const s = normalizar(a);
    if (/\b(no|falso|falsa|incorrecta|incorrecto|false|wrong)\b/.test(s)) return false;
    if (/\b(si|verdadero|verdadera|correcta|correcto|cierto|yes|true|right)\b/.test(s)) return true;
  }
  return null;
}

/** Índice de la opción elegida (0..n-1) o null. */
export function opcion(alts, opciones, lang) {
  const textos = opciones.map((o) => [normalizar(o), conNumeros(normalizar(notacionHablada(o, lang)))]);
  const letra = { a: 0, ah: 0, ha: 0, b: 1, be: 1, ve: 1, c: 2, ce: 2, se: 2, d: 3, de: 3 };
  for (const a of alts) {
    const crudo = normalizar(a);
    const s = conNumeros(crudo);
    // 1) coincide con el texto de una opción (importa en opciones numéricas)
    const exacta = textos.findIndex(([x, y]) => x === crudo || y === s || x === s);
    if (exacta >= 0) return exacta;
    // 2) número o letra
    const m = s.match(/^(?:(?:la|el|opcion|numero|respuesta|letra|option|number|answer|the) )*([1-4]|a|ah|ha|b|be|ve|c|ce|se|d|de)(?: (?:one|opcion|option))?$/);
    if (m) {
      const k = /\d/.test(m[1]) ? +m[1] - 1 : letra[m[1]];
      if (k < opciones.length) return k;
    }
  }
  for (const a of alts) {
    // 3) parte del texto de una sola opción
    const s = conNumeros(normalizar(a));
    if (s.length < 3) continue;
    const dentro = textos.map(([x, y], i) => ({ i, ok: [x, y].some((o) => o.length > 2 && (o.includes(s) || s.includes(o))) })).filter((r) => r.ok);
    if (dentro.length === 1) return dentro[0].i;
    const palabras = new Set(s.split(" ").filter((w) => w.length > 2));
    const puntos = textos.map(([, y]) => {
      const p = y.split(" ").filter((w) => w.length > 2);
      return p.length ? p.filter((w) => palabras.has(w)).length / p.length : 0;
    });
    const max = Math.max(...puntos);
    if (max >= 0.5 && puntos.filter((p) => p === max).length === 1) return puntos.indexOf(max);
  }
  return null;
}

/** Jugada hablada ("dama por efe siete", "e dos e cuatro") frente a una posición de chess.js. */
export function jugadaHablada(alts, chess) {
  const letras = { efe: "f", ef: "f", ge: "g", je: "g", hache: "h", ache: "h", be: "b", ve: "b", ce: "c", se: "c", de: "d", ah: "a" };
  const piezas = { dama: "q", reina: "q", queen: "q", torre: "r", rook: "r", alfil: "b", bishop: "b", caballo: "n", knight: "n", horse: "n", rey: "k", king: "k", peon: "p", pawn: "p" };
  const legales = chess.moves({ verbose: true });
  for (const a of alts) {
    let s = conNumeros(normalizar(a));
    if (/enroque|castle/.test(s)) {
      const largo = /largo|long/.test(s);
      const m = legales.find((x) => x.san.startsWith(largo ? "O-O-O" : "O-O") && (largo || !x.san.startsWith("O-O-O")));
      if (m) return { jugada: m };
    }
    s = s.split(" ").map((w) => letras[w] ?? w).join(" ");
    let tipo = null;
    for (const w of s.split(" ")) if (piezas[w]) tipo = piezas[w];
    const compacta = s.match(/\b([rdtac])([a-h] ?[1-8])\b/);
    if (!tipo && compacta) tipo = { r: "k", d: "q", t: "r", a: "b", c: "n" }[compacta[1]];
    const casillas = [...s.matchAll(/([a-h]) ?([1-8])/g)].map((m) => m[1] + m[2]);
    if (!casillas.length) continue;
    const destino = casillas[casillas.length - 1];
    let cand = legales.filter((x) => x.to === destino && (!x.promotion || x.promotion === "q"));
    if (casillas.length > 1) cand = cand.filter((x) => x.from === casillas[casillas.length - 2]);
    else if (tipo) cand = cand.filter((x) => x.piece === tipo);
    if (cand.length === 1) return { jugada: cand[0] };
    if (cand.length > 1) return { ambigua: true };
    return { ilegal: true };
  }
  return null;
}
