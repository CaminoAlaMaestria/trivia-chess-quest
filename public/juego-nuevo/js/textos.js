// Idioma, textos, categorías, niveles y concursantes.
const LANG_KEY = "trivialAjedrez.lang.v1"; // misma clave que la versión anterior

function detectar() {
  const url = new URLSearchParams(location.search).get("lang");
  if (url === "es" || url === "en") return url;
  try {
    const g = localStorage.getItem(LANG_KEY);
    if (g === "es" || g === "en") return g;
  } catch {}
  return (navigator.language || "es").startsWith("en") ? "en" : "es";
}

export let LANG = detectar();
document.documentElement.lang = LANG;

export function setLang(l) {
  if (l !== "es" && l !== "en") return;
  LANG = l;
  document.documentElement.lang = l;
  try { localStorage.setItem(LANG_KEY, l); } catch {}
}

export const bcp47 = () => (LANG === "en" ? "en-GB" : "es-ES");

export const CATS = [
  { id: "historia",   color: "#a866e8", icono: "📜", es: "Historia del ajedrez",  en: "Chess history" },
  { id: "actuales",   color: "#f58a35", icono: "🌟", es: "Jugadores actuales",    en: "Current players" },
  { id: "historicos", color: "#3f8ef0", icono: "👑", es: "Jugadores históricos",  en: "Historic players" },
  { id: "reglas",     color: "#2fb866", icono: "⚖️", es: "Reglas del ajedrez",    en: "Rules of chess" },
  { id: "teoria",     color: "#e9b824", icono: "📖", es: "Teoría de ajedrez",     en: "Chess theory" },
  { id: "problemas",  color: "#e5484d", icono: "🧩", es: "Problemas de ajedrez",  en: "Chess problems" },
];
export const cat = (id) => CATS.find((c) => c.id === id) || CATS[0];
export const nombreCat = (id) => cat(id)[LANG];

export const NIVELES = [
  { id: "iniciacion", seg: 60, pieza: "P", es: ["Iniciación", "Peón", "Preguntas fáciles"],                    en: ["Beginner", "Pawn", "Easy questions"] },
  { id: "basico1",    seg: 50, pieza: "N", es: ["Básico 1", "Caballo", "Preguntas sencillas"],                 en: ["Basic 1", "Knight", "Simple questions"] },
  { id: "basico2",    seg: 40, pieza: "B", es: ["Básico 2", "Alfil", "Preguntas algo más exigentes"],          en: ["Basic 2", "Bishop", "Slightly harder questions"] },
  { id: "medio",      seg: 40, pieza: "R", es: ["Medio", "Torre", "Preguntas difíciles"],                      en: ["Intermediate", "Rook", "Hard questions"] },
  { id: "avanzado",   seg: 30, pieza: "Q", es: ["Avanzado", "Dama", "Preguntas aún más difíciles"],            en: ["Advanced", "Queen", "Even harder questions"] },
  { id: "experto",    seg: 20, pieza: "K", es: ["Experto", "Rey", "Preguntas extremadamente difíciles"],       en: ["Expert", "King", "Extremely hard questions"] },
];
export const nivel = (id) => NIVELES.find((n) => n.id === id) || NIVELES[0];
export const nombreNivel = (id) => nivel(id)[LANG][0];
export const trofeoNivel = (id) => nivel(id)[LANG][1];
export const descNivel = (id) => nivel(id)[LANG][2];

export const ANIMALES = [
  { id: "zorro",    color: "#ff9a4a", es: "Zorro",    en: "Fox" },
  { id: "buho",     color: "#56b4ff", es: "Búho",     en: "Owl" },
  { id: "gato",     color: "#ff7eb6", es: "Gata",     en: "Cat" },
  { id: "conejo",   color: "#b690ff", es: "Conejo",   en: "Rabbit" },
  { id: "oso",      color: "#ffd23f", es: "Oso",      en: "Bear" },
  { id: "pinguino", color: "#ff6464", es: "Pingüina", en: "Penguin" },
];

const T = {
  es: {
    titulo: "Camino a la Maestría", antetitulo: "El concurso de ajedrez",
    bienvenida: "¡Bienvenidos a Camino a la Maestría! ¿Preparados para el concurso?",
    jugar: "Jugar", jugarVoz: "Jugar con voz", jugarVozDesc: "Te lo leo todo y respondes hablando",
    packs: "Packs temáticos", vitrina: "Vitrina", ajustes: "Ajustes",
    clasificacion: "Clasificación", crearPack: "Crear un pack",
    volver: "Volver", cerrar: "Cerrar", salir: "Salir", continuar: "Continuar", inicio: "Inicio",
    confirmarSalir: "¿Salir del concurso? Se perderá la partida.",
    cuantos: "¿Cuántas personas jugáis?", nivel: "Nivel", empezar: "¡Empezar el concurso!",
    infoNivel: "{desc}. {seg} segundos por pregunta. Premio: trofeo de {trofeo}.",
    comoSeJuega: "Cómo se juega",
    reglas: "Gira la ruleta y avanza hasta ese color. Consigue <b>los 6 quesitos</b>: en las casillas sede o acertando <b>3 preguntas seguidas</b>. Después vuelve a tu casilla de salida, sube por el radio central y acierta la <b>pregunta final</b> para ganar el trofeo de pieza del nivel. Si sois menos de seis, los bots completan la mesa (puedes quitarlos).",
    preparando: "Preparando las preguntas…", sinPreguntas: "No se han podido cargar las preguntas. Revisa tu conexión.",
    presentacion: "¡Conozcamos a los concursantes!", suerte: "¡Mucha suerte! Empieza {nombre}.",
    saltar: "Saltar", girar: "Girar la ruleta", turno: "Turno de {nombre}. ¡Gira la ruleta!",
    subir: "{nombre} tiene los seis quesitos. ¡Gira para subir al centro!",
    salida: "{nombre} llega a su casilla de salida. ¡Gira para subir al centro!",
    vuelta: "{nombre} tiene los seis quesitos. Vuelve a tu casilla de salida: ¡gira!",
    otraFinal: "{nombre} sigue en el centro. Gira para otra pregunta final.",
    ruleta: "¡{cat}!", sede: "Sede", centro: "Pregunta final", preguntaFinal: "¡{nombre} llega al centro! Pregunta final.",
    paraQuesito: "¡Por el quesito!", paraRacha: "Si aciertas, ¡quesito!", camino: "Camino al centro {n}/5",
    pregunta: "Pregunta", preguntaPara: "Pregunta para {nombre}.", opcionN: "Opción {n}", escuchar: "Escuchar", repetir: "Repetir",
    leerTablero: "Leer el tablero", hayDiagrama: "Esta pregunta tiene un diagrama.",
    escuchando: "Te escucho…", oido: "He oído: «{t}»", noEntendido: "No te he entendido. Di un número del 1 al 4.",
    ayudaVoz: "Di 1, 2, 3 o 4. También «repetir» o «tiempo».", quedan: "Quedan {s} segundos.",
    micDenegado: "No tengo permiso para el micrófono. Puedes seguir tocando las respuestas.",
    micNoSoportado: "Este navegador no permite responder con la voz. Prueba con Chrome.",
    bien: ["¡Correcto!", "¡Muy bien!", "¡Jaque mate a esa pregunta!", "¡Brillante!", "¡Así se hace!"],
    mal: ["¡Uy! No era esa.", "¡Casi!", "Esta vez no.", "Se escapó."],
    laCorrecta: "La respuesta era: {r}.", tiempo: "¡Se acabó el tiempo!",
    quesito: "¡Quesito de {cat} para {nombre}!", racha: "¡Tres seguidas! Quesito de {cat} para {nombre}.",
    sigue: "Sigue {nombre}.", pasa: "Turno para {nombre}.",
    apertura: "Apertura", medio: "Medio juego", final: "Final",
    faseMedio: "¡Entramos en el medio juego!", faseFinal: "¡Llega el final de la partida!",
    relampago: "Ronda relámpago",
    relampagoIntro: "¡Ronda relámpago! Te doy una respuesta y tú dices si es correcta. Cincuenta puntos por acierto.",
    esCorrecta: "¿Es correcta?", respuestaPropuesta: "Respuesta propuesta", si: "Sí, correcta", no: "No, es falsa",
    ayudaVF: "Di «sí» o «no».", turnoRelampago: "{nombre}, ¿preparado?",
    reto: "Reto del tablero", retoIntro: "¡Reto del tablero! Haz la jugada.", blancas: "Juegan las blancas", negras: "Juegan las negras",
    tocaPieza: "Toca la pieza y la casilla de destino.", ayudaJugada: "Di la jugada, por ejemplo «dama por efe siete», o «leer el tablero».",
    jugadaIlegal: "Esa jugada no es legal.", jugadaAmbigua: "Hay varias piezas que pueden ir ahí. Di la casilla de salida y la de llegada.",
    solucion: "Solución: {r}",
    clasificacionT: "Así va el concurso", puntos: "puntos", aciertos: "Aciertos", resultados: "Resultados finales",
    gana: "¡{nombre} gana el concurso y consigue el trofeo de {trofeo}!", otraVez: "Jugar otra vez",
    tiempoPartida: "Duración: {t}",
    vitrinaT: "Vitrina de trofeos", vitrinaD: "Gana un concurso en cada nivel para conseguir su pieza.", vaciar: "Vaciar vitrina",
    confirmarVaciar: "¿Borrar todos los trofeos?", bloqueado: "Por ganar",
    ajVozPres: "Voz de la presentadora", ajLeer: "Leer preguntas y respuestas", ajVoz: "Responder con la voz",
    ajVel: "Velocidad de lectura", ajSonido: "Efectos de sonido", ajRelampago: "Rondas especiales (relámpago y tablero)",
    ajPiezas: "Piezas del tablero", ajFondo: "Fondo del tablero", ajIdioma: "Idioma",
    fondos: { ondas: "Ondas en movimiento", casa: "En casa", camping: "Camping", playa: "Playa", ninguno: "Sin fondo" },
    vozAyuda: "El micrófono usa el reconocimiento de voz del navegador (en Chrome, de Google).",
    packsT: "Packs temáticos", packsD: "Preguntas creadas por la comunidad.", jugarPack: "Jugar este pack",
    denunciar: "Denunciar", modoVoz: "Modo voz", privacidad: "Privacidad", creditos: "Créditos y licencias",
    por: "por {a}", cargandoPacks: "Cargando packs…", sinPacks: "Todavía no hay packs publicados.",
    errorPacks: "No se han podido cargar los packs.", packActivo: "Pack: {n}", preguntasN: "{n} preguntas",
    modoVozOn: "Modo voz activado. Di «empezar» para jugar, o «dos jugadores» para cambiar el número. También puedes decir el nivel.",
    jugadoresN: "{n} concursantes", concursante1: "1 concursante", nivelElegido: "Nivel {n}.",
    leyenda: "Leyenda", preguntasTraducidas: "Traduciendo preguntas…",
    conBots: "Completar la mesa con bots ({n})", botsSi: "Con bots", botsNo: "Sin bots",
    tusJugadores: "Nombre y avatar (opcional)", tuNombre: "Tu nombre", nombreDe: "Nombre de quien juega con {animal}",
    fotoDe: "Poner avatar a {nombre}", club: "Club o escuela (opcional)",
    avisoRanking: "Con nombre, tu resultado sale en la clasificación pública. Usa un apodo. La foto solo se envía a Google si tú la adjuntas en Gemini.",
    sinRankingPack: "Las partidas con pack no puntúan en la clasificación.",
    saltarBots: "⏩ Pasar rápido los bots", botGira: "🤖 {nombre}: {cat}…",
    botBien: "🤖 {nombre} acierta la de {cat}.", botMal: "🤖 {nombre} falla la de {cat}.",
    ganaBot: "¡{nombre} gana el concurso! La próxima puede ser tuya.",
    guardando: "Guardando en la clasificación…", guardado: "✓ En la clasificación: {nombres}.",
    noGuardado: "No se ha podido guardar en la clasificación.", reintentar: "Reintentar",
    sinNombre: "Para entrar en la clasificación, escribe tu nombre antes de empezar.",
    individual: "Individual", clubes: "Clubes", cargando: "Cargando…",
    rankingD: "Los 20 mejores: más quesitos, después más puntos y después menos tiempo respondiendo.",
    clubesD: "Puntos sumados de cada club o escuela.", rankingVacio: "Todavía no hay resultados. ¡Sé el primero!",
    sinRanking: "La clasificación no está disponible ahora mismo.", quesitosN: "{n} quesitos", quesito1: "1 quesito", jugadorClub1: "1 jugador",
    enCabeza: "Va en cabeza {nombre} con {n} puntos",
    jugadoresClub: "{n} jugadores", mejor: "mejor: {n}", denunciarNombre: "Denunciar un nombre",
    fotoTitulo: "Tu avatar animal", cancelar: "Cancelar",
    fotoPasos: "1) Descarga la hoja de estilo. 2) Abre Gemini, adjunta tu foto y la hoja, y pega el texto. 3) Descarga el dibujo y elige la imagen aquí. La foto se envía a Google con tu cuenta, solo si tú la adjuntas allí.",
    fotoHoja: "Descargar la hoja de estilo", fotoAbrirGemini: "Abrir Gemini",
    fotoPromptTitulo: "Texto para Gemini", fotoCopiar: "Copiar el texto", fotoCopiado: "¡Copiado!",
    fotoPrompt: "Convierte a la persona de mi foto en un animal con el mismo estilo de dibujo que los personajes de la otra imagen. Elige el que mejor le pegue: zorro, búho, gato, conejo, oso o pingüino. Conserva sus gafas, barba o peinado, color de pelo, sonrisa y ropa. Solo cabeza y hombros, de frente y centrado, sobre fondo azul oscuro liso, en formato cuadrado y sin texto.",
    fotoElegirGenerada: "Elegir la imagen generada", fotoQuitar: "Quitar el avatar",
    fotoIlegible: "No puedo abrir esa imagen. Prueba con otra.",
    fotoNoIA: "Esta imagen no está marcada como generada por IA: solo se acepta el dibujo que te hizo Gemini.",
    fotoListo: "¡Aquí está tu avatar!", fotoUsar: "Usar esta imagen", fotoOtra: "Elegir otra imagen",
  },
  en: {
    titulo: "Road to Mastery", antetitulo: "The chess quiz show",
    bienvenida: "Welcome to Road to Mastery! Ready for the show?",
    jugar: "Play", jugarVoz: "Play by voice", jugarVozDesc: "I read everything and you answer out loud",
    packs: "Themed packs", vitrina: "Trophies", ajustes: "Settings",
    clasificacion: "Ranking", crearPack: "Create a pack",
    volver: "Back", cerrar: "Close", salir: "Quit", continuar: "Continue", inicio: "Home",
    confirmarSalir: "Quit the show? This game will be lost.",
    cuantos: "How many people are playing?", nivel: "Level", empezar: "Start the show!",
    infoNivel: "{desc}. {seg} seconds per question. Prize: {trofeo} trophy.",
    comoSeJuega: "How to play",
    reglas: "Spin the wheel and move to that colour. Collect <b>all 6 wedges</b>: on headquarters squares or by answering <b>3 in a row</b>. Then go back to your start square, climb the spoke and answer the <b>final question</b> to win the level's piece trophy. With fewer than six people, bots fill the table (you can turn them off).",
    preparando: "Getting the questions ready…", sinPreguntas: "Could not load the questions. Check your connection.",
    presentacion: "Let's meet our contestants!", suerte: "Good luck! {nombre} starts.",
    saltar: "Skip", girar: "Spin the wheel", turno: "{nombre}'s turn. Spin the wheel!",
    subir: "{nombre} has all six wedges. Spin to climb to the centre!",
    salida: "{nombre} is back at the start square. Spin to climb to the centre!",
    vuelta: "{nombre} has all six wedges. Head back to your start square: spin!",
    otraFinal: "{nombre} is still in the centre. Spin for another final question.",
    ruleta: "{cat}!", sede: "Headquarters", centro: "Final question", preguntaFinal: "{nombre} reaches the centre! Final question.",
    paraQuesito: "For a wedge!", paraRacha: "Get it right for a wedge!", camino: "Road to the centre {n}/5",
    pregunta: "Question", preguntaPara: "Question for {nombre}.", opcionN: "Option {n}", escuchar: "Listen", repetir: "Repeat",
    leerTablero: "Read the board", hayDiagrama: "This question has a diagram.",
    escuchando: "Listening…", oido: "I heard: “{t}”", noEntendido: "I didn't catch that. Say a number from 1 to 4.",
    ayudaVoz: "Say 1, 2, 3 or 4. Or “repeat” or “time”.", quedan: "{s} seconds left.",
    micDenegado: "No microphone permission. You can still tap the answers.",
    micNoSoportado: "This browser can't take voice answers. Try Chrome.",
    bien: ["Correct!", "Well done!", "Checkmate to that question!", "Brilliant!", "That's the way!"],
    mal: ["Oh! Not that one.", "Close!", "Not this time.", "It got away."],
    laCorrecta: "The answer was: {r}.", tiempo: "Time's up!",
    quesito: "{cat} wedge for {nombre}!", racha: "Three in a row! {cat} wedge for {nombre}.",
    sigue: "{nombre} goes again.", pasa: "Over to {nombre}.",
    apertura: "Opening", medio: "Middlegame", final: "Endgame",
    faseMedio: "We're into the middlegame!", faseFinal: "The endgame is here!",
    relampago: "Lightning round",
    relampagoIntro: "Lightning round! I give you an answer and you say if it's right. Fifty points each.",
    esCorrecta: "Is it right?", respuestaPropuesta: "Proposed answer", si: "Yes, it's right", no: "No, it's wrong",
    ayudaVF: "Say “yes” or “no”.", turnoRelampago: "{nombre}, ready?",
    reto: "Board challenge", retoIntro: "Board challenge! Make the move.", blancas: "White to move", negras: "Black to move",
    tocaPieza: "Tap the piece and its destination square.", ayudaJugada: "Say the move, like “queen takes f7”, or “read the board”.",
    jugadaIlegal: "That move isn't legal.", jugadaAmbigua: "Several pieces can go there. Say the from and to squares.",
    solucion: "Solution: {r}",
    clasificacionT: "Standings", puntos: "points", aciertos: "Correct", resultados: "Final results",
    gana: "{nombre} wins the show and takes the {trofeo} trophy!", otraVez: "Play again",
    tiempoPartida: "Time: {t}",
    vitrinaT: "Trophy case", vitrinaD: "Win a show at each level to earn its piece.", vaciar: "Empty case",
    confirmarVaciar: "Delete all trophies?", bloqueado: "To be won",
    ajVozPres: "Host's voice", ajLeer: "Read questions and answers", ajVoz: "Answer by voice",
    ajVel: "Reading speed", ajSonido: "Sound effects", ajRelampago: "Special rounds (lightning and board)",
    ajPiezas: "Board pieces", ajFondo: "Board background", ajIdioma: "Language",
    fondos: { ondas: "Moving waves", casa: "At home", camping: "Camping", playa: "Beach", ninguno: "None" },
    vozAyuda: "The microphone uses your browser's speech recognition (Google's in Chrome).",
    packsT: "Themed packs", packsD: "Questions made by the community.", jugarPack: "Play this pack",
    denunciar: "Report", modoVoz: "Voice mode", privacidad: "Privacy", creditos: "Credits and licences",
    por: "by {a}", cargandoPacks: "Loading packs…", sinPacks: "No published packs yet.",
    errorPacks: "Could not load the packs.", packActivo: "Pack: {n}", preguntasN: "{n} questions",
    modoVozOn: "Voice mode on. Say “start” to play, or “two players” to change the number. You can also say the level.",
    jugadoresN: "{n} contestants", concursante1: "1 contestant", nivelElegido: "Level {n}.",
    leyenda: "Legend", preguntasTraducidas: "Translating questions…",
    conBots: "Fill the table with bots ({n})", botsSi: "With bots", botsNo: "Without bots",
    tusJugadores: "Name and avatar (optional)", tuNombre: "Your name", nombreDe: "Name of whoever plays as {animal}",
    fotoDe: "Add an avatar for {nombre}", club: "Club or school (optional)",
    avisoRanking: "With a name, your result appears on the public ranking. Use a nickname. Your photo is only sent to Google if you attach it in Gemini yourself.",
    sinRankingPack: "Games with a pack don't count for the ranking.",
    saltarBots: "⏩ Fast-forward the bots", botGira: "🤖 {nombre}: {cat}…",
    botBien: "🤖 {nombre} gets the {cat} one.", botMal: "🤖 {nombre} misses the {cat} one.",
    ganaBot: "{nombre} wins the show! The next one could be yours.",
    guardando: "Saving to the ranking…", guardado: "✓ On the ranking: {nombres}.",
    noGuardado: "Could not save to the ranking.", reintentar: "Retry",
    sinNombre: "To enter the ranking, type your name before starting.",
    individual: "Individual", clubes: "Clubs", cargando: "Loading…",
    rankingD: "Top 20: most wedges, then most points, then least answering time.",
    clubesD: "Total points of each club or school.", rankingVacio: "No results yet. Be the first!",
    sinRanking: "The ranking is not available right now.", quesitosN: "{n} wedges", quesito1: "1 wedge", jugadorClub1: "1 player",
    enCabeza: "{nombre} is in the lead with {n} points",
    jugadoresClub: "{n} players", mejor: "best: {n}", denunciarNombre: "Report a name",
    fotoTitulo: "Your animal avatar", cancelar: "Cancel",
    fotoPasos: "1) Download the style sheet. 2) Open Gemini, attach your photo and the sheet, and paste the text. 3) Download the drawing and pick the image here. Your photo is sent to Google under your own account, only if you attach it there.",
    fotoHoja: "Download the style sheet", fotoAbrirGemini: "Open Gemini",
    fotoPromptTitulo: "Text for Gemini", fotoCopiar: "Copy the text", fotoCopiado: "Copied!",
    fotoPrompt: "Turn the person in my photo into an animal drawn in the same style as the characters in the other image. Pick the one that suits them best: fox, owl, cat, rabbit, bear or penguin. Keep their glasses, beard or hairstyle, hair colour, smile and clothes. Head and shoulders only, facing the camera and centred, on a plain dark blue background, square format, no text.",
    fotoElegirGenerada: "Choose the generated image", fotoQuitar: "Remove avatar",
    fotoIlegible: "I can't open that image. Try another one.",
    fotoNoIA: "This image is not marked as AI-generated: only the drawing Gemini made for you can be used.",
    fotoListo: "Here is your avatar!", fotoUsar: "Use this image", fotoOtra: "Choose another image",
  },
};

export function t(clave, vars) {
  let s = T[LANG][clave] ?? T.es[clave] ?? clave;
  if (typeof s === "string" && vars) {
    for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  }
  return s;
}
export const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
