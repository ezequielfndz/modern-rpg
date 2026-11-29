# Sitio de reseñas RPG, fases 0 a 3: plan de construcción

> **Para quien ejecute:** SUB-SKILL REQUERIDA: usar superpowers:subagent-driven-development (recomendado) o superpowers:executing-plans para implementar este plan tarea por tarea. Los pasos usan casillas `- [ ]` para llevar el avance.

**Objetivo:** Publicar en Vercel un sitio de reseñas de juegos RPG con panel de administración (CRUD de juegos), inicio de sesión con GitHub y Google, y reseñas y puntuaciones de usuarios protegidas con RLS.

**Arquitectura:** Next.js (App Router) sirve las páginas y ejecuta server actions. Supabase aporta Postgres, Auth y Storage; los permisos viven en políticas RLS de la base, no solo en la interfaz. La lógica pura (validación, slugs, promedios) va en `src/lib/` con tests de Vitest; las políticas se prueban con pgTAP.

**Stack:** Next.js + TypeScript, Tailwind, shadcn/ui, Supabase (`@supabase/ssr`), zod, Vitest, pgTAP (`supabase test db`, requiere Docker), Playwright, npm, Node 20 o superior. Versiones: las estables vigentes al ejecutar, anotadas en `docs/decisiones/`.

**Spec:** `docs/superpowers/specs/2026-11-29-rpg-resenas-design.md`

## Restricciones globales

- Idioma de la interfaz y el contenido: español. Código, tablas y columnas: inglés (`snake_case` en la base).
- Costo cero: solo planes gratuitos de Vercel y Supabase.
- Rol admin solo para Ezequiel, guardado en `profiles.role`; nunca decidido en el navegador.
- Login solo con GitHub y Google. Sin email y contraseña en esta etapa.
- Una sola reseña por usuario y juego.
- Sin comentarios en estas fases.
- Versiones reales (generadas por `create-next-app`): Next.js 16.4.6 con `cacheComponents` y `partialPrefetching` activados, React 19.3, Tailwind 4.3.3. Esta versión difiere de lo que conocía quien escribió el plan. Antes de las Tareas 2, 4, 6, 7 y 9, leer la guía correspondiente en `node_modules/next/dist/docs/` (ver `AGENTS.md`). Confirmado en la documentación oficial (ver `docs/decisiones/0005-autenticacion.md`): el archivo que refresca la sesión es `src/proxy.ts` (antes `middleware.ts`), la clave pública de Supabase se llama `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, y todo lo que lee cookies o sesión debe ir dentro de un `<Suspense>`.
- Ningún dato de ejemplo se presenta como real: los marca `is_placeholder = true` y se muestran con la etiqueta "Ejemplo".
- Ningún contenido de terceros con derechos: las portadas las sube Ezequiel desde el panel.
- Accesibilidad básica: navegación por teclado, contraste, `alt` en imágenes.
- Decisión del plan, a revisar: la puntuación es un entero de **1 a 10**.
- Repositorio: `modern-rpg` (https://github.com/ezequielfndz/modern-rpg).

## Foco de revisión

Entradas que el spec no menciona y que tienen que funcionar bien (cada una tiene su test en la tarea indicada):

1. Una reseña con HTML o `<script>` se muestra como texto, sin ejecutarse (Tarea 9).
2. Un segundo intento de reseñar el mismo juego se rechaza o edita la existente (Tareas 8 y 9).
3. Un usuario normal que llama directamente a una acción de admin es rechazado, aunque no vea el botón (Tareas 3 y 6).
4. Un juego sin reseñas muestra "Sin puntuaciones", no `NaN` ni `0` (Tarea 5).
5. Dos juegos con el mismo título no chocan en la URL (Tarea 5).

## Estructura de archivos

```
supabase/migrations/        esquema, RLS, storage (SQL)
supabase/tests/             pruebas pgTAP de políticas
supabase/seed.sql           datos de ejemplo (is_placeholder = true)
src/lib/supabase/           client.ts, server.ts, proxy.ts (updateSession)
src/lib/auth/session.ts     getCurrentUser, requireAdmin
src/lib/games/              schema.ts (validación, slug), actions.ts
src/lib/reviews/            schema.ts, rating.ts, actions.ts
src/app/                    layout, portada, /login, /auth/callback
src/app/juegos/             listado y detalle público
src/app/admin/juegos/       panel CRUD
src/components/             ui/ (shadcn), layout y piezas propias
src/proxy.ts                 refresca la sesión (en Next 16 se llama proxy)
e2e/                        humo con Playwright
docs/                       README, ROADMAP, decisiones, specs, plans
```

---

### Tarea 0: Repositorio y documentación base (fase 0)

**Archivos:**
- Crear: `README.md`, `docs/ROADMAP.md`, `docs/decisiones/0001-stack.md`, `docs/decisiones/0002-login-github-google.md`
- Copiar: el spec y este plan a `docs/superpowers/`

**Interfaces:**
- Produce: repositorio `modern-rpg` en GitHub, proyecto de Supabase y proyecto de Vercel (vacío, conectado al repo).

- [ ] **Paso 1 (Ezequiel):** crear el repositorio en GitHub, el proyecto en Supabase y el proyecto en Vercel; pasar a Claude solo el nombre del repo (las claves van a variables de entorno, nunca al repo).
- [ ] **Paso 2:** crear `docs/ROADMAP.md` con las fases 0 a 7 del spec y casillas de estado; fase 0 en curso.
- [ ] **Paso 3:** escribir las dos notas de decisión (por qué Next + Supabase; por qué login solo con GitHub y Google), cada una con contexto, decisión y alternativas descartadas, tomadas del spec.
- [ ] **Paso 4:** escribir `README.md` con descripción, stack, cómo correrlo (a completar en la Tarea 1) y enlace al roadmap.
- [ ] **Paso 5:** verificar que `git status` esté limpio y que los archivos estén en `main`. Commit: `docs: base del proyecto, roadmap y decisiones`.

### Tarea 1: Esqueleto Next.js con herramientas de calidad

**Archivos:**
- Crear: proyecto Next.js con TypeScript y Tailwind; `vitest.config.ts`, `.github/workflows/ci.yml`, `.env.example`
- Test: `src/lib/smoke.test.ts`

**Interfaces:**
- Produce: scripts `npm run dev`, `build`, `lint`, `typecheck`, `test`.

- [ ] **Paso 1:** inicializar Next.js (App Router, `src/`, TypeScript, Tailwind, ESLint) en la raíz del repo e inicializar shadcn/ui.
- [ ] **Paso 2:** escribir `smoke.test.ts` con el test `"el entorno de tests funciona"` que afirma `1 + 1 === 2`; correr `npm test` y ver que falla porque Vitest no está configurado.
- [ ] **Paso 3:** instalar y configurar Vitest (entorno `node`, alias `@` a `src`) y el script `test`; correr `npm test`; debe pasar.
- [ ] **Paso 4:** agregar el script `typecheck` (`tsc --noEmit`) y el workflow de CI que corre `lint`, `typecheck`, `test` y `build` en cada push.
- [ ] **Paso 5:** crear `.env.example` con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y completar la sección "Cómo correrlo" del README.
- [ ] **Paso 6:** correr los cuatro scripts; todos deben pasar. Commit: `chore: esqueleto Next.js con CI y Vitest`.

### Tarea 2: Identidad visual, layout y primer deploy (fase 1)

**Archivos:**
- Crear: `src/components/layout/header.tsx`, `footer.tsx`, `theme-toggle.tsx`; `docs/decisiones/0003-librerias-ui.md`
- Modificar: `src/app/layout.tsx`, `src/app/page.tsx`, `tailwind` y estilos globales

**Interfaces:**
- Produce: layout con cabecera y pie, tema oscuro por defecto con alternancia, componente `Header()` con enlaces a `/juegos` y espacio para el estado de sesión.

- [ ] **Paso 1:** revisar el sitio de cada librería de la lista (Animate UI, Forge UI, Uiverse, Vengeance UI) y escribir `0003-librerias-ui.md` con cuáles se usan y por qué; UI Lora queda descartada por orientarse a React Native.
- [ ] **Paso 2 (Ezequiel decide):** presentar dos o tres propuestas de identidad (paleta, tipografía, nombre) y esperar su elección; registrar el nombre elegido.
- [ ] **Paso 3:** implementar la identidad en las variables de tema, con oscuro por defecto y preferencia guardada (con `try/catch` en el acceso al almacenamiento).
- [ ] **Paso 4:** construir `Header`, `Footer` y la portada con un bloque principal animado usando una librería elegida en el paso 1.
- [ ] **Paso 5:** correr `lint`, `typecheck`, `test`, `build`; abrir la portada y revisar a ancho de teléfono y de escritorio.
- [ ] **Paso 6:** conectar el repo a Vercel y hacer el primer deploy; anotar la URL en el README y marcar la fase 1 en el roadmap. Commit: `feat: identidad visual, layout y primer deploy`.

### Tarea 3: Esquema, RLS y pruebas de políticas para juegos (fase 2)

**Archivos:**
- Crear: `supabase/migrations/0001_profiles_games.sql`, `supabase/migrations/0002_covers_storage.sql`
- Test: `supabase/tests/rls_games.test.sql`

**Interfaces:**
- Produce: tablas `profiles(id uuid pk → auth.users, display_name text, avatar_url text, role text check in ('user','admin') default 'user')` y `games(id uuid pk, slug text unique, title, studio, release_year int, platforms text[], genres text[], review_body text, rating int check 1..10, cover_path text, is_placeholder bool default false, created_at, updated_at)`; función `public.is_admin() returns boolean`; bucket público `covers`; trigger que crea el perfil al registrarse un usuario.

- [ ] **Paso 1:** escribir `rls_games.test.sql` (pgTAP) con los tests `anon_can_read_games`, `anon_cannot_insert_game`, `user_cannot_insert_game`, `user_cannot_update_game`, `admin_can_insert_update_delete_game`, `user_cannot_make_self_admin`, `covers_public_read` y `covers_admin_only_write`.
- [ ] **Paso 2:** `supabase start` y `supabase test db`; los tests deben fallar (las tablas no existen).
- [ ] **Paso 3:** escribir las migraciones con RLS activada en `profiles` y `games`: lectura pública de `games`; escritura de `games` solo si `is_admin()`; cada usuario lee y edita su perfil pero no puede cambiar `role`.
- [ ] **Paso 4:** `supabase db reset` y `supabase test db`; todos los tests deben pasar.
- [ ] **Paso 5:** aplicar las migraciones al proyecto de Supabase en la nube y marcar a Ezequiel como admin con un UPDATE manual (documentado en el README, sin dejar el correo en el repo). Commit: `feat(db): perfiles, juegos, RLS y storage de portadas`.

### Tarea 4: Clientes de Supabase y acceso con GitHub y Google

**Archivos:**
- Crear: `src/lib/supabase/client.ts`, `server.ts`, `proxy.ts`, `src/proxy.ts`, `src/lib/auth/session.ts`, `src/lib/auth/next-path.ts`, `src/lib/auth/actions.ts`, `src/components/auth/`, `src/app/login/page.tsx`, `src/app/auth/callback/route.ts`
- Test: `src/lib/auth/session.test.ts`

**Interfaces:**
- Produce: `createClient()` (navegador y servidor); `getCurrentUser(): Promise<{ id: string; email: string | null; role: 'user' | 'admin' } | null>`; `requireAdmin(): Promise<{ id: string; role: 'admin' }>` que redirige a `/login` si no hay sesión y responde 404 si el usuario no es admin.
- Consumes: tablas y función de la Tarea 3.

- [ ] **Paso 1 (Ezequiel):** crear la app OAuth de GitHub y el cliente OAuth de Google, y cargarlos en Supabase Auth; registrar las URL de redirección de desarrollo y de Vercel.
- [ ] **Paso 2:** escribir `session.test.ts` con los tests `"requireAdmin redirige a /login sin sesión"`, `"requireAdmin devuelve 404 para un usuario normal"` y `"requireAdmin devuelve el usuario si es admin"`, con el cliente de Supabase simulado; verlos fallar.
- [ ] **Paso 3:** implementar `getCurrentUser` y `requireAdmin` en `session.ts`.
- [ ] **Paso 4:** correr los tests; deben pasar.
- [ ] **Paso 5:** implementar los clientes, el `proxy.ts` que refresca la sesión, la página `/login` con los dos botones y la ruta `/auth/callback` que vuelve a la página de origen (parámetro `next` validado para aceptar solo rutas internas).
- [ ] **Paso 6:** probar a mano el login con ambos proveedores y el cierre de sesión; mostrar el estado de sesión en `Header`. Commit: `feat(auth): login con GitHub y Google`.

### Tarea 5: Lógica pura de juegos (validación, slug, promedio)

**Archivos:**
- Crear: `src/lib/games/schema.ts`, `src/lib/reviews/rating.ts`
- Test: `src/lib/games/schema.test.ts`, `src/lib/reviews/rating.test.ts`

**Interfaces:**
- Produce: `slugify(title: string): string`; `uniqueSlug(base: string, existing: string[]): string`; `gameInputSchema` (zod) con `title`, `studio` (1 a 120 caracteres), `release_year` (entero entre 1980 y el año actual + 2), `platforms` y `genres` (listas con al menos un elemento), `review_body` (hasta 20000 caracteres), `rating` (entero 1 a 10); `averageRating(ratings: number[]): number | null`.

- [ ] **Paso 1:** escribir los tests: `slugify("The Witcher 3: Wild Hunt") === "the-witcher-3-wild-hunt"`; `slugify("Pokémon Ñandú") === "pokemon-nandu"`; `uniqueSlug("elden-ring", ["elden-ring"]) === "elden-ring-2"`; `uniqueSlug("elden-ring", ["elden-ring", "elden-ring-2"]) === "elden-ring-3"`; `gameInputSchema` rechaza `rating` 0 y 11, año 1900 y `platforms` vacío; `averageRating([]) === null`; `averageRating([8, 9, 9]) === 8.7`.
- [ ] **Paso 2:** correr `npm test`; deben fallar.
- [ ] **Paso 3:** implementar las funciones y el esquema en los archivos indicados.
- [ ] **Paso 4:** correr `npm test`; deben pasar. Commit: `feat: validación de juegos, slugs y promedio`.

### Tarea 6: Panel de administración de juegos (CRUD)

**Archivos:**
- Crear: `src/lib/games/actions.ts`, `src/app/admin/juegos/page.tsx`, `nuevo/page.tsx`, `[id]/editar/page.tsx`, `src/components/games/game-form.tsx`
- Test: `src/lib/games/actions.test.ts`

**Interfaces:**
- Consumes: `requireAdmin`, `gameInputSchema`, `uniqueSlug`.
- Produce: `createGame(formData: FormData): Promise<{ ok: true; slug: string } | { ok: false; errors: Record<string, string[]> }>`; `updateGame(id: string, formData: FormData)` con el mismo tipo de retorno; `deleteGame(id: string): Promise<{ ok: true } | { ok: false; error: string }>`. Portada: archivo de imagen de hasta 5 MB (JPG, PNG o WebP) subido al bucket `covers`.

- [ ] **Paso 1:** escribir `actions.test.ts` con los tests `"createGame rechaza a un usuario que no es admin"`, `"createGame devuelve errores por campo con datos inválidos"`, `"createGame genera un slug único si el título ya existe"`, `"createGame rechaza una portada que no es imagen"`, `"createGame rechaza una portada de más de 5 MB"` y `"deleteGame rechaza a un no admin"`; verlos fallar.
- [ ] **Paso 2:** implementar las tres acciones; cada una llama primero a `requireAdmin()`.
- [ ] **Paso 3:** correr los tests; deben pasar.
- [ ] **Paso 4:** construir el listado del panel (con confirmación antes de borrar), el formulario compartido por "nuevo" y "editar" con errores por campo anunciados a lectores de pantalla, y la subida de portada con vista previa.
- [ ] **Paso 5:** probar a mano el ciclo completo crear, editar, borrar con la cuenta admin, y confirmar que con otra cuenta `/admin/juegos` responde 404. Commit: `feat(admin): CRUD de juegos`.

### Tarea 7: Páginas públicas de juegos

**Archivos:**
- Crear: `src/app/juegos/page.tsx`, `src/app/juegos/[slug]/page.tsx`, `src/components/games/game-card.tsx`, `games-filter.tsx`, `src/app/sitemap.ts`
- Test: `src/lib/games/filter.test.ts`

**Interfaces:**
- Produce: `filterGames(games: GameSummary[], opts: { query: string; genre: string | null }): GameSummary[]` (búsqueda sin distinguir mayúsculas ni tildes, tomada del buscador del proyecto de café).

- [ ] **Paso 1:** escribir los tests de `filterGames`: ignora tildes y mayúsculas (`"pokemon"` encuentra "Pokémon"), combina texto y género, y devuelve todo con filtros vacíos; verlos fallar.
- [ ] **Paso 2:** implementar `filterGames` y correr los tests.
- [ ] **Paso 3:** construir el listado (con la búsqueda y el género guardados en la URL), el detalle con la reseña de Ezequiel, la etiqueta "Ejemplo" para los datos provisorios, metadatos Open Graph y datos estructurados `Review`, y `sitemap.ts`.
- [ ] **Paso 4:** correr `lint`, `typecheck`, `test`, `build` y revisar a ancho de teléfono. Commit: `feat: páginas públicas de juegos y sitemap`.

### Tarea 8: Esquema y RLS de reseñas de usuarios (fase 3)

**Archivos:**
- Crear: `supabase/migrations/0003_reviews.sql`
- Test: `supabase/tests/rls_reviews.test.sql`

**Interfaces:**
- Produce: tabla `reviews(id uuid pk, game_id uuid → games on delete cascade, user_id uuid → profiles on delete cascade, rating int check 1..10, body text check length 20..2000, created_at, updated_at, unique (game_id, user_id))`; vista `game_rating_stats(game_id, review_count, average_rating)`.

- [ ] **Paso 1:** escribir `rls_reviews.test.sql` con `anon_can_read_reviews`, `anon_cannot_insert_review`, `user_can_insert_own_review`, `user_cannot_insert_review_as_someone_else`, `user_cannot_insert_second_review_for_same_game`, `user_can_update_and_delete_own_review`, `user_cannot_update_others_review` y `admin_can_delete_any_review`.
- [ ] **Paso 2:** correr `supabase test db`; deben fallar.
- [ ] **Paso 3:** escribir la migración con RLS: lectura pública; inserción solo con sesión y `user_id = auth.uid()`; edición y borrado solo del propio autor, o admin para borrar.
- [ ] **Paso 4:** `supabase db reset` y `supabase test db`; deben pasar. Aplicar a la nube. Commit: `feat(db): reseñas de usuarios con RLS`.

### Tarea 9: Reseñas y puntuaciones en la interfaz

**Archivos:**
- Crear: `src/lib/reviews/schema.ts`, `src/lib/reviews/actions.ts`, `src/components/reviews/review-form.tsx`, `review-list.tsx`
- Modificar: `src/app/juegos/[slug]/page.tsx`
- Test: `src/lib/reviews/schema.test.ts`, `src/lib/reviews/actions.test.ts`, `src/components/reviews/review-list.test.tsx`

**Interfaces:**
- Consumes: `getCurrentUser`, `averageRating`, tabla `reviews`.
- Produce: `reviewInputSchema` (`rating` entero 1 a 10; `body` recortado, de 20 a 2000 caracteres); `saveReview(gameId: string, formData: FormData): Promise<{ ok: true } | { ok: false; errors: Record<string, string[]> }>` (crea o edita la reseña propia); `deleteReview(reviewId: string): Promise<{ ok: true } | { ok: false; error: string }>`.

- [ ] **Paso 1:** escribir los tests: el esquema rechaza texto de 19 y de 2001 caracteres y puntuación 0 y 11; `"saveReview rechaza si no hay sesión"`; `"saveReview edita la reseña existente en vez de duplicar"`; `"deleteReview rechaza al que no es autor ni admin"`; en `review-list.test.tsx`, `"muestra HTML y script como texto"` (una reseña con `<script>alert(1)</script>` aparece como texto literal y no genera ningún elemento `script`) y `"un juego sin reseñas muestra 'Sin puntuaciones'"`; verlos fallar.
- [ ] **Paso 2:** implementar el esquema, las dos acciones y `ReviewList` (renderiza el texto siempre como texto de React, nunca con HTML sin escapar).
- [ ] **Paso 3:** correr los tests; deben pasar.
- [ ] **Paso 4:** construir `ReviewForm` (visible solo con sesión; sin sesión, un botón "Iniciar sesión para reseñar" que vuelve a la misma página; el formulario se rellena con la reseña propia si ya existe), integrarlo con el promedio y el recuento en el detalle del juego, y agregar el botón de borrar para autor y admin.
- [ ] **Paso 5:** probar a mano con tres cuentas (visitante, usuario, admin). Commit: `feat: reseñas y puntuaciones de usuarios`.

### Tarea 10: Datos de ejemplo, humo end to end y cierre de la fase 3

**Archivos:**
- Crear: `supabase/seed.sql`, `e2e/smoke.spec.ts`, `playwright.config.ts`
- Modificar: `README.md`, `docs/ROADMAP.md`

- [ ] **Paso 1:** escribir `supabase/seed.sql` con 3 juegos de ejemplo con `is_placeholder = true` y texto que diga claramente que es provisorio (sin imágenes de terceros).
- [ ] **Paso 2:** escribir `e2e/smoke.spec.ts` con `"la portada carga"`, `"el listado muestra los juegos de ejemplo con la etiqueta Ejemplo"`, `"un anónimo en /admin/juegos termina en /login"` y `"un anónimo ve el botón para iniciar sesión en el detalle de un juego"`; correr con `npx playwright test` contra el servidor local.
- [ ] **Paso 3:** pasar `lint`, `typecheck`, `test`, `build`, `supabase test db` y Playwright; todo debe pasar.
- [ ] **Paso 4:** revisar la accesibilidad del flujo de reseña con teclado y lector de pantalla, y los contrastes en ambos temas.
- [ ] **Paso 5:** hacer el deploy a producción en Vercel con las variables de entorno, repetir el humo contra la URL pública, y actualizar el README (capturas y URL) y el roadmap (fases 0 a 3 hechas). Commit: `docs: cierre de la fase 3`.
