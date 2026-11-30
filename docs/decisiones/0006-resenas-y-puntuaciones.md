# 0006: Reseñas y puntuaciones de usuarios

Fecha: 2026-11-30. Estado: aceptada.

## Contexto
Las personas con cuenta pueden escribir una reseña de un juego y, si quieren, puntuarlo (pedido original: "reseñar y puntuar si quiere"). Esta nota fija las reglas de la tabla `reviews` y quién puede hacer qué.

## Decisiones
- **Una reseña por persona y juego.** Restricción única `(game_id, user_id)`. Un segundo intento se rechaza en la base; la interfaz lo ofrecerá como edición.
- **El texto es obligatorio (20 a 2000 caracteres); la puntuación es opcional (1 a 10).** Así se respeta que puntuar sea voluntario. El promedio ignora las reseñas sin puntuación y es `null` si no hay ninguna; la interfaz muestra "Sin puntuaciones".
- **Lectura pública, escritura con sesión.** Cualquiera lee. Solo una persona con sesión escribe, y solo a su nombre (`user_id = auth.uid()`).
- **Edición y borrado del propio autor.** Al editar solo se cambian `rating` y `body`: no se puede mover la reseña a otro juego ni cambiar de autor (permisos por columna).
- **El admin puede borrar cualquier reseña**, no editarlas.
- **Promedio en una vista** (`game_rating_stats`): cantidad de reseñas, cantidad de puntuaciones y promedio con un decimal, calculado en la base.
- **El texto se muestra siempre como texto**, nunca como HTML (se aplica en la interfaz, Tarea 9).

## Qué se descartó
- **Reseña y puntuación obligatorias las dos:** obliga a puntuar a quien solo quiere opinar.
- **Comentarios sobre reseñas:** fuera de las fases 0 a 3 (ver diseño, sección de decisiones).

## Cómo se verifica
`supabase/tests/database/rls_reviews.test.sql` (15 pruebas de permisos y reglas), con `npx supabase test db`.
