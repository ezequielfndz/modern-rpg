# 0011: Reseña de la semana

Fecha: 2026-12-05. Estado: aceptada. Fase 6 del [diseño de comunidad](../superpowers/specs/2026-11-30-comunidad-design.md).

## Contexto
Cada semana la comunidad vota la mejor reseña y la ganadora queda destacada. Hacía falta decidir dónde viven las reglas de votación, cómo se cierra una semana sin tareas programadas y qué pasa si se borra la reseña que va ganando.

## Decisiones
- **Semana = lunes a domingo en hora de Argentina.** `public.week_start(ts)` en la base y `weekStartOf()` en el código dan el mismo resultado (con pruebas para el domingo 23:30 y el lunes 00:30). Argentina no usa horario de verano, así que el desfase fijo de UTC-3 alcanza.
- **Las reglas las exige la base, no la interfaz.** Un trigger en `review_votes` rechaza votar la propia reseña (`RV001`), una reseña de otra semana (`RV002`) y una reseña inexistente o de un juego no publicado (`RV003`). La restricción única (persona, semana) impide votar dos veces, aunque se abran dos pestañas. El cliente solo manda la reseña: la persona y la semana las pone la base.
- **El voto es definitivo.** No hay permiso de update ni de delete desde el cliente, ni siquiera para el admin. Por eso la interfaz pide confirmar antes de enviar.
- **Los votos son privados.** Cada persona ve solo el suyo. Los conteos se publican únicamente de semanas cerradas, para que nadie vote por la que ya va ganando.
- **La ganadora se calcula, no se guarda.** La vista `weekly_winners` toma las semanas terminadas y elige la reseña con más votos; si empatan, la más antigua (y luego el id, para que el resultado sea estable). Como borrar una reseña borra sus votos, si la ganadora se elimina o su juego deja de estar publicado, gana sola la segunda más votada. No hay cron ni función de cierre, y visitar una página nunca escribe en la base.
- **La vista corre con los permisos de quien la creó** (no `security_invoker`) a propósito: es la única forma pública de ver conteos y solo muestra semanas cerradas.
- **Dónde se vota:** en `/semana` y en la reseña dentro de la ficha del juego. La portada muestra la última ganadora, y la ficha marca las reseñas que ganaron alguna semana.

## Qué se descartó
- **Guardar la ganadora al cerrar la semana** (con una función `close_weeks()` o un cron): agrega una escritura que puede fallar y obliga a decidir qué hacer si la ganadora se borra. Calcularla es más simple y siempre coincide con los datos actuales.
- **Cambiar o quitar el voto durante la semana:** más flexible, pero abre la puerta a votar y desvotar según cómo vaya el conteo. Se prefirió un voto definitivo con confirmación.
- **Mostrar el conteo en vivo:** más emocionante, pero incentiva el efecto arrastre.
- **Antigüedad mínima de la cuenta para votar:** con una comunidad chica dejaría la votación sin votantes.
- **Enlace en la cabecera:** la cabecera ya es lo más apretado en celular; `/semana` se enlaza desde la portada y el pie.

## Riesgos conocidos
- **Cuentas falsas.** Una persona con varias cuentas de GitHub podría inflar votos. La defensa hoy es el inicio de sesión con GitHub, un voto por semana, no votar lo propio y la regla en `/reglas`. Si aparecen abusos, se puede sumar una condición (antigüedad, por ejemplo) en el trigger sin tocar nada más.
- **El historial refleja el estado actual.** Si se borra una reseña, la ganadora de esa semana cambia. La Fase 7 (insignias) tendrá que guardar su propia copia cuando entregue una insignia por ganar.
- **Semanas sin votos** no tienen ganadora: la vista no devuelve fila y la portada sigue mostrando la última anterior.

## Cómo se verifica
- `rls_weekly_votes.test.sql` (32 pruebas) con `npx supabase test db`: cálculo de la semana, cada regla del trigger, privacidad de los votos, que no se pueden editar ni borrar, desempate, ganadora que se borra y juego no publicado.
- Vitest: `week`, `actions` y `queries` de `src/lib/votes`, y los componentes de `/semana`, el botón de voto, la reseña destacada y la marca en la lista de reseñas.
- Pruebas de humo (`npm run e2e`): `/semana` carga, está en el sitemap, y la portada y el pie la enlazan.
- Recorrido manual con dos cuentas: reseñar, votar con confirmación, comprobar que no se puede votar lo propio ni dos veces y que no aparece conteo; y, con datos de una semana pasada, ver la ganadora en la portada.
