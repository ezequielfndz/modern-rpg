# 0009: Perfiles públicos y favoritos

Fecha: 2026-12-02. Estado: aceptada. Fase 4 del [diseño de comunidad](../superpowers/specs/2026-11-30-comunidad-design.md).

## Contexto
Cada persona con cuenta tiene un perfil público con su nombre, su descripción, sus reseñas y sus favoritos. Esta nota fija cómo se identifica el perfil, qué se puede editar y qué se descartó.

## Decisiones
- **Dirección del perfil: `/u/<usuario>`.** El `username` es público, único, de 3 a 20 caracteres (minúsculas, números y guion bajo). Nunca se usa el correo ni el id interno en la dirección.
- **El usuario se genera al registrarse** desde el usuario de GitHub (en minúsculas, con guion bajo en lugar de guion). Si choca, está reservado o no sirve, lleva un sufijo al azar; como último recurso sale del id. Se puede cambiar desde `/perfil`. Si alguien escribe mayúsculas, se pasan a minúsculas en vez de rechazarse.
- **Usuarios reservados** (`admin`, `administrador`, `moderador`, `soporte`, `editor`, `modern_rpg`, `modernrpg`): no se pueden elegir, para que nadie se haga pasar por el sitio. La lista vive en la base (`reserved_usernames()`) y se repite en el código.
- **Límites de texto:** nombre de 2 a 40 caracteres, descripción de hasta 280. Se exigen en la base (checks) y en el código (zod), y todo texto se muestra como texto, nunca como HTML.
- **Juegos favoritos: uno por categoría y persona.** Categorías: historia, jugabilidad, banda sonora y mundo. La lista está en un solo archivo de código y se repite en un check de la tabla `favorite_games`. Los favoritos se guardan al elegirlos, sin botón.
- **Personajes favoritos: hasta 3 nombres de texto libre** (1 a 40 caracteres, sin repetidos), guardados en `profiles.favorite_characters`. No son una categoría de juego porque los personajes no son una tabla del sitio.
- **Permisos:** el perfil lo edita solo su dueña o dueño y nunca puede tocar `role` (permisos por columna, comprobados con pgTAP). Cada acción de servidor vuelve a validar la sesión.
- **Avatar:** el de GitHub, sin subida propia por ahora.
- **Los perfiles no se indexan** (`noindex`) ni entran al sitemap hasta tener moderación (Fase 5): son texto libre de personas.
- **La sesión no cambia.** `CurrentUser` sigue igual; la página de edición busca el perfil por el id de la sesión.
- **Favoritos con "buscar y luego editar o crear"**, no con upsert, porque los permisos por columna solo dejan cambiar `game_id` al editar.

## Qué se descartó
- **"El más disfrutado" como categoría:** pedido de Ezequiel, redundante con las otras.
- **Personajes como categoría de juego ("Mejores personajes"):** mezcla dos cosas distintas.
- **Dirección por id (`/u/<uuid>`):** ilegible y no se puede compartir con comodidad.
- **Subir avatar propio:** requiere moderar imágenes; queda para después de la Fase 5.

## Cómo se verifica
- `supabase/tests/database/rls_profiles.test.sql` (29 pruebas de usuario, permisos, personajes y favoritos), con `npx supabase test db`.
- Pruebas de Vitest de `src/lib/profiles` (validación, acciones, consultas) y de los componentes del perfil.
- Pruebas de humo (`npm run e2e`): perfil inexistente o inválido da 404 y `/perfil` pide iniciar sesión.
