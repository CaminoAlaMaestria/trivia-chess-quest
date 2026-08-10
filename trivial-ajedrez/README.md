# Camino a la Maestría — Trivial de Ajedrez 🧩♟️

Juego tipo *Trivial Pursuit* con dinámica de ajedrez, en **español**, listo para empaquetar con **AppCreator24**.

## Contenido del paquete

```
trivial-ajedrez/
├─ index.html                       # el juego completo (tablero, ruleta, quesitos)
├─ data/preguntas.json              # 120 preguntas, 6 categorías, 2 niveles
├─ android-permisos.xml             # permisos Android para AppCreator24
├─ scripts/actualizar_preguntas.mjs # validación + rotación diaria
└─ .github/workflows/actualizar-preguntas.yml  # cron 20:00 UTC = 21:00 España
```

## Categorías (quesitos)

| Color | Categoría |
|---|---|
| 🟣 | Historia del ajedrez |
| 🔵 | Jugadores históricos |
| 🟠 | Jugadores actuales |
| 🟢 | Reglas del ajedrez |
| 🟡 | Teoría de ajedrez |
| 🔴 | Problemas de ajedrez (con diagramas de Lichess en nivel avanzado) |

## Reglas del juego

0. Elige **1–6 jugadores** al empezar (o con "Nueva partida").
1. Pulsa **GO** (la ruleta central) para tirar 1–6.
2. El peón avanza por el anillo exterior casilla a casilla.
3. Al caer en una casilla se plantea una pregunta de su categoría.
4. Acertar = tiras otra vez. Fallar = pasa el turno al siguiente jugador.
5. Las **casillas sede** (con círculo blanco) otorgan el **quesito** de esa categoría al acertar.
6. Al **3er acierto seguido** también ganas el quesito del **color de la casilla** en la que estés (la racha se reinicia).
7. Con los **6 quesitos**, avanza hasta la **casilla de salida** del peón (el peón se detiene allí), y desde ahí **sube por el radio central** casilla a casilla contestando preguntas.
8. Al llegar al **centro** se plantea una **pregunta final al azar**: si aciertas, ganas la partida 🏆 y el trofeo de pieza del nivel.


## Niveles

- **Iniciación**: preguntas básicas, sin diagramas.
- **Avanzado**: preguntas técnicas y diagramas FEN renderizados por Lichess.

Cambia de nivel con el botón "Nivel" de la barra superior.

## Actualización automática

El workflow de GitHub Actions se ejecuta a las **20:00 UTC (21:00 España)** cada día:
valida el banco de preguntas (formato, duplicados, mínimo de 100) y rota el orden
para que las partidas no se repitan, y hace commit del resultado.

Lanzarlo a mano: pestaña **Actions → Actualizar preguntas → Run workflow**.

## Empaquetar en AppCreator24

1. Sube el contenido de esta carpeta a tu repositorio/hosting (o usa los archivos locales).
2. Crea una app tipo **WebView / HTML local** y apunta a `index.html`.
3. Añade los permisos de `android-permisos.xml`.
4. Activa JavaScript, DOM Storage y orientación vertical.

## Añadir preguntas

Edita `data/preguntas.json`:

```json
{
  "categoria": "reglas",
  "nivel": "avanzado",
  "pregunta": "¿…?",
  "opciones": ["A", "B", "C", "D"],
  "correcta": 0,
  "fen": "opcional, para diagramas"
}
```

## Novedades

- **Fondo de escena**: botón "Fondo" para jugar sobre una mesa en casa, en el camping o en la playa.
- **Problemas interactivos**: en la categoría roja aparece a veces un tablero real donde debes ejecutar el movimiento (mate en 1, mejor jugada o continuación de una apertura).
- **Ruleta por color**: la ruleta señala un color y el peón avanza exactamente hasta la siguiente casilla de ese color.
