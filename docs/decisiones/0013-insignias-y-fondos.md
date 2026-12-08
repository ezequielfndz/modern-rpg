# 0013: Insignias y fondos del perfil

Fecha: 2026-12-05. Estado: aceptada.

## Contexto
La comunidad ya escribe reseñas, propone juegos y vota. Faltaba un reconocimiento visible que invitara a participar sin dar ventajas en las votaciones.

## Decisiones
- **Las insignias se guardan; no se calculan al mirar.** Son logros: si después se borra una reseña, la insignia queda. Nada las quita solo. Solo se pierde una si el administrador la borra.
- **`award_badges()` reparte, es repetible y la puede llamar cualquiera.** Solo inserta las que corresponden (`on conflict do nothing`), así que no hay nada que abusar. Se llama al terminar la migración (retroactivo) y cada vez que se abre un perfil, `/perfil` o `/semana`. Si falla, la página sigue: `awardBadges()` nunca lanza. No hay tareas programadas.
- **Catálogo de ocho insignias:** Primera reseña, Cronista (5 reseñas), Cartografía (un juego propuesto aprobado), Cuatro estrellas (favorito en las cuatro categorías), Reseña de la semana, Leyenda semanal (3 semanas), Pionero (cuenta anterior a 2027) y Beta tester. En la fase 8 se sumó una novena, «Voz de la comunidad» (ver [0014](0014-discusiones-y-sugerencias.md)).
- **Beta tester es manual.** La columna `badges.manual` la distingue y `award_badges()` no la reparte. La da el administrador desde el SQL Editor (ver `docs/guias/insignias-manuales.md`). Nadie puede darse insignias desde el cliente: la tabla solo se puede leer.
- **Las elecciones del perfil las valida un trigger** (`profiles.featured_badge` y `profiles.background`): BD001 si la insignia no es tuya, BD002 si el fondo está bloqueado o no existe. Quitar una insignia limpia la elección que dependía de ella.
- **Los fondos viven en el código; la base guarda el identificador** y qué insignia lo desbloquea. Agregar un fondo es código, no datos. Son decoraciones suaves sobre la tarjeta (máx. 18 % de color) y una prueba comprueba el contraste 4.5:1 de cada texto en claro y oscuro con el peor caso de cada fondo.
- **Sin insignia elegida se destaca la de mayor orden** entre las ganadas, para que un perfil con logros no quede vacío.
- **El tooltip no usa JavaScript:** aparece al pasar el cursor, al enfocar con el teclado y al tocar (en un `span` enfocable, porque Safari en iPhone no enfoca los botones al tocar).
- **Ni ventajas ni peso:** las insignias no cambian los votos ni los permisos.

## Qué se descartó
- **Calcular las insignias al vuelo:** pierde el carácter de logro (borrar una reseña las quitaría) y recalcula en cada visita.
- **Tarea programada para repartirlas:** agrega infraestructura y retraso; repartir al abrir la página alcanza.
- **Fondos como imágenes:** pesan, no escalan a claro y oscuro y no se pueden verificar por contraste.
- **Mostrar la insignia al lado del nombre en cada reseña:** queda como mejora futura.

## Cómo se verifica
- `rls_badges.test.sql` y `rls_badges_manual.test.sql` (`npx supabase test db`): catálogo público, nadie escribe desde el cliente, reglas de `award_badges()`, BD001 y BD002, retroactividad y limpieza al quitar una insignia.
- Vitest: lógica de `src/lib/badges`, `pickFeatured`, íconos, tooltip accesible, estantería, formulario y la prueba de contraste de los fondos.
- e2e: `/reglas` muestra el apartado «Insignias y fondos».
- Prueba manual: perfil público en claro, oscuro y 375 px, con cursor, teclado y toque.
