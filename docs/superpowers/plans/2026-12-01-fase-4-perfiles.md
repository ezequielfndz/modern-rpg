# Fase 4: perfiles. Plan de implementación

> Para quien ejecute: tareas con casillas (`- [ ]`). Método de siempre: tests primero (paso A), código después (paso B), verificación con `npm.cmd run lint`, `typecheck`, `test`, `build`, `e2e` y `npx.cmd supabase test db`.

**Objetivo:** que cada persona con cuenta tenga un perfil público (`/u/<usuario>`) con nombre, descripción, sus reseñas, sus juegos favoritos por categoría y hasta 3 personajes favoritos, y pueda editarlo desde `/perfil`.

**Arquitectura:** columnas nuevas en `profiles` (`username`, `bio`, `favorite_characters`) y una tabla `favorite_games` con una fila por persona y categoría. La lista de categorías vive en un solo archivo de código y se repite en un `check` de la base. Todas las páginas con datos de sesión o de base van dentro de `<Suspense>` con `await connection()`, como el resto del sitio.

**Stack:** Next.js 16 (cacheComponents), Supabase (RLS + pgTAP), zod 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-30-comunidad-design.md` (secciones 4, 7 y 8).

## Restricciones globales
- Textos de la interfaz en español rioplatense (voseo); la puntuación se muestra solo como número.
- Desde el cliente solo se escriben columnas permitidas por `grant` de columnas; `role` nunca.
- Toda acción de servidor llama ella misma a `getCurrentUser()`.
- Los textos de personas se muestran como texto (React escapa); nada de HTML.
- Estilo glass y fuentes ya definidos (Metamorphous títulos, Alegreya Sans texto).

## Decisiones propias (para que las revises)
- **Usuario público (`username`)**: 3 a 20 caracteres, minúsculas, números y guion bajo; único. Al registrarse se genera desde el usuario de GitHub (o `jugador` + 4 caracteres si choca o falta). Editable. Sirve para la dirección `/u/<usuario>`, así el correo y el id interno nunca aparecen.
- **Nombre visible**: 2 a 40 caracteres. **Descripción**: hasta 280, opcional.
- **Juegos favoritos** (confirmado por Ezequiel el 2026-12-01): un juego por categoría y persona. Categorías: `historia`, `jugabilidad`, `banda_sonora`, `mundo`. Hoy todos los juegos son públicos; en la Fase 5 se limitará a los publicados.
- **Personajes favoritos** (pedido de Ezequiel): hasta 3 nombres de texto libre, de 1 a 40 caracteres, guardados en `profiles.favorite_characters`. Como los personajes no son una tabla, no son una categoría de juego: se muestran aparte. Se ignoran repetidos sin distinguir mayúsculas.
- **Usuarios reservados** (`admin`, `moderador`, `soporte`, `editor`, `modern_rpg`…) no se pueden elegir, para que nadie se haga pasar por el sitio.
- **Avatar**: el de GitHub, sin subida propia en esta fase.
- Los perfiles no entran al sitemap y llevan `noindex` hasta tener moderación (Fase 5).
- El enlace "Editar perfil" en el perfil propio llega con la Tarea 19, junto con `/perfil`.

## Revisión de casos que el spec no dice
- Dos personas eligen el mismo `username` a la vez: gana la primera, la segunda ve "Ese usuario ya está en uso" (no un error genérico).
- `/u/<usuario>` inexistente o con formato inválido: 404, sin consultar la base si el formato es inválido.
- Perfil sin reseñas ni favoritos: se ve completo, con texto de invitación, no vacío.
- Intentar editar el perfil de otra persona o poner `role`: la base lo rechaza.
- Un juego favorito que se borra: la fila desaparece sola (`on delete cascade`).

---

### Tarea 16: Base de datos de perfiles y favoritos

**Archivos**
- Crear: `supabase/migrations/20261201120000_profiles_username_favorites.sql`
- Test: `supabase/tests/database/rls_profiles.test.sql`

**Interfaces**
- Produce: `profiles.username text not null unique`, `profiles.bio text`, tabla `profiles.favorite_characters text[]` (máximo 3), `favorite_games(user_id, category, game_id, created_at, primary key (user_id, category))`.

- [x] Paso 1 (hecho, 29 pruebas): tests pgTAP (`rls_profiles.test.sql`): el trigger de alta genera `username` válido y único aunque dos personas tengan el mismo usuario de GitHub; `username` con mayúsculas, espacios o menos de 3 caracteres es rechazado; la persona edita su `display_name`, `username`, `bio` y `favorite_characters` pero no su `role`; máximo 3 personajes de hasta 40 caracteres; no puede editar el perfil ajeno; anon lee perfiles; cada quien inserta, cambia y borra solo sus favoritos; no se puede insertar una categoría fuera de la lista; un favorito apunta solo a juegos existentes; borrar el juego borra el favorito.
- [ ] Paso 2: correr `npx.cmd supabase test db`. Esperado: falla.
- [ ] Paso 3: migración. Agregar columnas con respaldo para los perfiles existentes, `check` de formato en `username`, ampliar `grant update` a `(display_name, username, bio)`, reemplazar `handle_new_user` para generar `username`, crear `favorite_games` con RLS (select público; insert/update/delete solo propios) y `check (category in (...))`.
- [ ] Paso 4: tests en verde, también la suite anterior (29/29 más los nuevos).
- [ ] Paso 5: commit.

### Tarea 17: Lógica de perfiles (validación, categorías, consultas, acciones) — hecha

**Archivos**
- Crear: `src/lib/profiles/{categories,schema,types,queries,actions}.ts`
- Test: `src/lib/profiles/{categories,schema,actions}.test.ts`

**Interfaces**
- Produce: `FAVORITE_CATEGORIES: readonly { id: string; label: string }[]` (historia, jugabilidad, banda sonora, mundo), `isCategoryId(v: unknown): v is CategoryId`, `isValidUsername(v: string): boolean`, `profileInputSchema` (zod: `display_name`, `username`, `bio`, `favorite_characters` de hasta 3 con espacios recortados y sin vacíos ni repetidos), `getProfileByUsername(username: string): Promise<PublicProfile | null>`, `listProfileReviews(userId: string)`, `listFavorites(userId: string)`, `saveProfile(formData: FormData): Promise<SaveProfileResult>` (`{ ok: true; username } | { ok: false; errors }`), `setFavorite(category: string, gameId: string | null)` (null quita el favorito).
- Consume: `getCurrentUser()`, `createClient()`, `createPublicClient()`.

- [ ] Paso 1: tests. Schema: `username` válido/inválido (espacios, 2 y 21 caracteres, guion, vacío, reservados; las mayúsculas se pasan a minúsculas en vez de rechazarse), `display_name` 1 y 41 caracteres, `bio` de 281 caracteres, 4 personajes, un personaje de 41 caracteres, personajes vacíos o repetidos (`Aerith` y `aerith`), espacios en los bordes se recortan. Acciones: sin sesión devuelve error y no llama a la base; datos inválidos devuelven errores por campo; choque de `username` (código `23505`) devuelve "Ese usuario ya está en uso"; `setFavorite` con categoría inexistente devuelve error.
- [ ] Paso 2: correr `npm.cmd test`. Esperado: falla por módulos inexistentes.
- [ ] Paso 3: implementar. Las acciones reciben `FormData` y devuelven `{ ok: true } | { ok: false; errors }` como `saveReview`; revalidan `/u/<usuario>` y `/perfil`.
- [ ] Paso 4: tests en verde, lint y typecheck.
- [ ] Paso 5: commit.

### Tarea 18: Página pública `/u/[username]` y enlaces — hecha

**Archivos**
- Crear: `src/app/u/[username]/page.tsx`, `src/components/profiles/{profile-header,favorites-grid,profile-reviews}.tsx`
- Modificar: `src/components/reviews/review-list.tsx` (autor enlaza al perfil; `ReviewItem` suma `username`), `src/lib/reviews/{queries,types}.ts`, `next.config.ts` (permitir `avatars.githubusercontent.com`)
- Test: ampliar `review-list.test.tsx`, y `e2e/smoke.spec.ts`

**Interfaces**
- Consume: las funciones de la tarea 17.

- [ ] Paso 1: tests. `review-list`: el nombre del autor es un enlace a `/u/<username>`; si no hay `username` se muestra sin enlace. e2e: `/u/<usuario-inexistente>` responde 404; `/u/Mayusculas Raras` responde 404.
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: página con cascarón estático + componente de datos dentro de `<Suspense>` + `await connection()`; `generateMetadata` con título del perfil; `ArcaneBackdrop` y glass como en `/juegos`; perfil vacío con texto de invitación.
- [ ] Paso 4: tests y e2e en verde.
- [ ] Paso 5: commit.

### Tarea 19: Edición del perfil en `/perfil` y acceso desde la cabecera — hecha

**Archivos**
- Crear: `src/app/perfil/page.tsx`, `src/components/profiles/{profile-form,favorites-form}.tsx`
- Modificar: `src/components/auth/auth-button.tsx` (enlace "Mi perfil" a `/perfil`), `src/components/profiles/profile-header.tsx` (`editHref` opcional: "Editar perfil" solo para la dueña o el dueño), `src/app/u/[username]/page.tsx`, `src/lib/profiles/queries.ts` (`getProfileById(id)`).
- Test: `profile-form.test.tsx`, `favorites-form.test.tsx`, ampliar `profile-header.test.tsx`, `queries.test.ts` y `e2e/smoke.spec.ts`.

**Decisiones**
- `session.ts` no cambia: la página de edición busca el perfil por el id de la sesión (`getProfileById`), así `CurrentUser` sigue igual.
- Los favoritos de juegos se guardan al elegir (sin botón); el nombre, usuario, descripción y personajes se guardan con "Guardar cambios".
- Sin sesión, `/perfil` redirige a `/login?next=/perfil`.

### Tarea 20: Cierre de la fase

**Archivos**
- Crear: `docs/decisiones/0009-perfiles.md`
- Modificar: `docs/ROADMAP.md`, `supabase/seed.sql` (favoritos de ejemplo no; solo comentarios si hace falta), `README.md`

- [ ] Paso 1: ADR con las decisiones propias de arriba y su motivo; marcar Fase 4 como hecha en el roadmap; actualizar la lista de funciones del README.
- [ ] Paso 2: recorrido manual completo: registrarse, editar perfil, elegir favoritos, ver el perfil desde una reseña, probar en el teléfono.
- [ ] Paso 3: commit y push; confirmar el deploy en Vercel y las Redirect URLs.

## Autorrevisión
- Cobertura del spec (sección 7, Fase 4): perfil público con nombre editable, descripción, reseñas con enlace al juego y favoritos por categoría: tareas 16 a 19.
- Nombres consistentes: `username`, `bio`, `favorite_games`, `FAVORITE_CATEGORIES`, `getProfileByUsername`, `setFavorite`, `saveProfile` se usan igual en todas las tareas.
