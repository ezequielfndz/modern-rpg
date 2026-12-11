# Trivia RPG: diseño

Fecha: 2026-12-10. Estado: para aprobar. Fase: 9.

## Intención
Sumar un juego rápido que dé motivos para volver al sitio entre reseñas y votos: partidas de 10 preguntas sobre juegos RPG, con puntos por acertar, por responder rápido y por encadenar aciertos, y rankings semanal e histórico. Para el portafolio muestra lógica en el servidor (tiempos, puntajes, anti-trampa) y no solo formularios.

## Metas
- Partida de 10 preguntas al azar de todo el banco (modo «Mezcla») o de un juego elegido.
- Puntaje por pregunta: **3** si acierta, **+bonus de velocidad** y **+1 de racha**.
- Ranking semanal y ranking histórico, públicos.
- Preguntas cargadas desde el panel de admin.

## No metas (por ahora)
- Preguntas propuestas por la comunidad.
- Preguntas generadas desde el catálogo (año o estudio de cada juego): queda como mejora posterior.
- Insignia de trivia, partidas contra otras personas, modo sin cuenta.

## Reglas del juego
- **Tiempo:** 10 segundos por pregunta. Pasado ese tiempo cuenta como no respondida: 0 puntos y se corta la racha.
- **Acierto:** 3 puntos.
- **Bonus de velocidad:** responder en menos de 1 s da +5, de 1 a 2 s +4, de 2 a 3 s +3, de 3 a 4 s +2, de 4 a 5 s +1. Desde los 5 s no hay bonus. Solo se da si acierta.
- **Racha:** +1 desde la segunda respuesta correcta seguida. Un error o una pregunta sin responder la corta.
- **Máximo por pregunta:** 9 (3 + 5 + 1). **Máximo por partida:** 89 (la primera no lleva racha).
- **Límite:** 3 partidas por día (día argentino). Una partida iniciada cuenta aunque se abandone, para que nadie reinicie hasta que le toquen preguntas fáciles.
- **Modo por juego:** solo aparece para juegos con al menos 10 preguntas publicadas. «Mezcla» requiere al menos 10 en total.
- Las preguntas de una partida no se repiten y las 4 opciones salen en orden distinto cada vez.
- **Rankings:** el semanal toma la **mejor partida** de cada persona en la semana (lunes a domingo, hora argentina, igual que los votos); el histórico **suma** los puntos de todas sus partidas terminadas. Desempata quien terminó antes. Solo cuentan partidas terminadas.

## Cómo se construye (enfoque elegido)
El servidor manda: el navegador nunca recibe la respuesta correcta antes de contestar y el tiempo lo mide la base de datos.

- **`trivia_questions`:** enunciado, 4 opciones, índice de la correcta, explicación opcional, `game_id` opcional, estado (borrador/publicada). **Nadie la lee con la API** (RLS sin lectura pública); solo el admin la gestiona.
- **`trivia_runs`** y **`trivia_run_questions`:** una partida y sus 10 preguntas con el orden de opciones sorteado, la hora en que se mostró cada una y la respuesta elegida. Solo la persona dueña ve lo suyo.
- **`trivia_results`:** una fila por partida terminada (usuario, semana, puntaje, fecha). Es pública y de solo lectura: de ahí salen los dos rankings, sin vistas «definer» (que el Advisor marca).
- **Funciones en la base** (`security definer`, solo para usuarios con sesión): `trivia_start(game)`, `trivia_question(run)` (entrega la pregunta actual sin la respuesta y fija la hora de salida), `trivia_answer(run, opción)` (mide el tiempo, calcula puntos y devuelve la correcta con su explicación; en la décima cierra la partida). Todo el cálculo de puntos vive en SQL, en un solo lugar, y se prueba con pgTAP. Quedan como avisos aceptados del Advisor, igual que `award_badges`.
- **El reloj visible** en pantalla es solo una ayuda; vale el del servidor, con 1 s de tolerancia por la demora de red.

### Pantallas
- `/trivia`: explicación breve, botón «Jugar» (Mezcla o un juego), partidas que quedan hoy y los dos rankings en pestañas. Los rankings se ven sin sesión.
- `/trivia/jugar/[id]`: pregunta, 4 botones (también con las teclas 1 a 4), barra de tiempo con un tramo marcado para el bonus, y tras responder, acierto o error con la explicación y «Siguiente».
- `/trivia/resultado/[id]`: puntaje, desglose (aciertos, bonus, racha), lugar en el ranking semanal y «Jugar de nuevo».
- `/admin/trivia`: alta, edición y baja de preguntas, con filtro por juego.
- Accesibilidad: el tiempo no se anuncia segundo a segundo; el resultado de cada pregunta sí (`aria-live`); la animación respeta «reducir movimiento».

## Alternativas descartadas
- **Evaluar en el navegador:** más simple, pero la respuesta viaja con la pregunta y el puntaje se falsifica. No sirve para un ranking.
- **Una API propia con la clave secreta de Supabase:** hace lo mismo que las funciones en la base, pero obliga a usar la clave de servicio en la app. Se evita.
- **Vistas para los rankings:** vuelven a generar el error «Security Definer View» del Advisor.

## Preguntas de partida
Unas 40, sobre juegos conocidos, escritas por mí y **verificadas en la web antes de entregarlas**, cargadas con una migración de datos. Las agregás o editás desde el panel.

## Cómo se entrega (tareas)
60. Base de datos: tablas, funciones, RLS y pgTAP.
61. Lógica del servidor (acciones y consultas) con tests.
62. Pantalla de juego y resultado.
63. Portada `/trivia` con rankings y enlace en la cabecera.
64. Panel de admin de preguntas.
65. Preguntas iniciales, ADR 0017, roadmap y README.

## Decisiones que tomé yo
Tope de 3 partidas por día; que abandonar cuenta como partida usada; mínimo de 10 preguntas para cada modo; desempate por quien terminó antes; los rankings muestran el nombre público y el avatar, nunca el email; 1 s de tolerancia de red.
