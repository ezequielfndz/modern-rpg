# 0017: Trivia RPG

Fecha: 2026-12-12. Estado: aceptada. Diseño completo en `docs/superpowers/specs/2026-12-10-trivia-design.md`.

## Contexto
Una partida de preguntas de RPG para jugar en la comunidad, con ranking semanal e histórico. Lo que más importa: que nadie pueda ver las respuestas ni hacer trampa con el reloj, sin usar la clave de servicio en la app.

## Reglas
- 10 preguntas por partida, 10 segundos cada una. Se puede jugar «Mezcla» (hacen falta 10 preguntas publicadas en total) o un juego (hacen falta 10 publicadas de ese juego).
- 3 puntos por acierto. Bono de velocidad: +5 si se responde en menos de 1 s, un punto menos por segundo, nada desde los 5 s. Racha: +1 desde el segundo acierto seguido. Máximo por partida: 89.
- 3 partidas por día (día argentino). Una partida abandonada cuenta como usada. Se retoma una partida activa de la última hora.
- Ranking semanal: la mejor partida de cada persona en la semana. Histórico: suma de todas sus partidas. Desempata quien terminó antes.

## Cómo se protege
- `trivia_questions` es solo para admin (lleva la respuesta). Al empezar, la base copia las 10 preguntas a `trivia_run_questions` (con las opciones mezcladas) y esa copia solo la lee su dueña cuando la partida terminó.
- El tiempo lo mide la base (`served_at`, `answered_at`), no el navegador. Una pregunta pasada de 11 s se cierra sola.
- Las partidas se manejan con funciones `security definer` (`trivia_start`, `trivia_question`, `trivia_answer`); `trivia_settle` es interna y nadie puede ejecutarla. Los rankings son funciones `security invoker` sobre `trivia_results`, de lectura pública.
- Errores propios: TR001 (sin sesión), TR002 (límite diario), TR003 (faltan preguntas), TR004 (partida ajena o inexistente), TR005 (partida terminada), TR006 (pregunta no servida o ya respondida).

## Avisos del Security Advisor que se aceptan
- **`trivia_start`, `trivia_question`, `trivia_answer`: ejecutables por usuarios con sesión.** Es la única forma de jugar; cada una exige sesión y valida que la partida sea de quien llama. No entregan la respuesta de una pregunta que todavía no fue respondida.
- **`trivia_available`: ejecutable por visitantes y con sesión.** Solo devuelve cuántas preguntas publicadas hay por modo, para mostrar la pantalla de inicio. Nunca devuelve texto ni respuestas.
Cada aviso se puede marcar como ignorado en el Advisor con una nota que apunte a este ADR.

## Preguntas
- La migración `20261212120000_trivia_preguntas_iniciales.sql` carga 102 preguntas publicadas. Cada dato se verificó en fuentes web (sobre todo Wikipedia) antes de incluirla; se descartó lo discutible, como ventas, rankings y «el primero/el mejor».
- Si el título del juego existe en el catálogo, la pregunta queda ligada a él (modo por juego); si no, queda general. La migración se puede repetir sin duplicar y reemplaza las 12 preguntas de prueba.
- Para agregar, editar o despublicar preguntas está el panel `/admin/trivia`.
- Borrar una pregunta no rompe partidas ya jugadas: la copia de la partida conserva su texto.

## Qué queda fuera
Captcha, partidas contra otras personas en vivo y rankings por juego. Se pueden sumar sin cambiar el modelo.
