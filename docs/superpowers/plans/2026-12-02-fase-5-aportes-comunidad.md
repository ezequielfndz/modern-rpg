# Fase 5: aportes de la comunidad. Plan de implementación

> Para quien ejecute: tareas con casillas (`- [ ]`). Método de siempre: tests primero (paso A), código después (paso B), verificación con `npm run lint`, `typecheck`, `test`, `build`, `e2e` y `npx supabase test db`. Un commit por tarea, formato `tipo: mensaje`.

**Objetivo:** que cualquier persona con cuenta pueda proponer juegos con portada, que Ezequiel u otro admin los apruebe o rechace con motivo, que se pueda reportar contenido, y que existan reglas de la comunidad.

**Arquitectura:** `games` gana un estado (`pending`, `published`, `rejected`) y datos de quién lo propuso; la lectura pública solo ve `published` (lo exige la base con RLS, no el código). Las portadas de usuarios van a `covers/users/<id>/`. Los reportes y las propuestas se revisan en el panel de admin. El aviso de rechazo se ve dentro del sitio (`/aportes`), sin correo.

**Stack:** Next.js 16 (cacheComponents), Supabase (RLS, Storage, pgTAP), zod 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-30-comunidad-design.md` (secciones 4, 5, 8 y 9).

## Restricciones globales
- Textos de la interfaz en español rioplatense (voseo); la puntuación se muestra solo como número.
- Lo que ve el público lo decide la base de datos (RLS), nunca solo el código de la interfaz.
- Toda acción de servidor llama ella misma a `getCurrentUser()` o `requireAdmin()`.
- Los textos de personas se muestran como texto; nada de HTML.
- Imágenes de usuarios: solo JPG, PNG o WebP de hasta 5 MB, en la carpeta propia.
- Estilo glass, fuentes y fondo ya definidos.

## Decisiones de Ezequiel (2026-12-02)
1. Una persona puede tener varias propuestas a la vez.
2. Las portadas deben cumplir las reglas de la comunidad (nada ilegal, sexualizado o de tono subido) y las aprueba Ezequiel u otro admin a cargo.
3. Si un aporte se rechaza, se le avisa a la persona el motivo.

## Decisiones mías (para que las revises)
- **Juegos propuestos sin reseña del editor.** Hoy `games.rating` y `games.review_body` son obligatorios porque son la opinión de Ezequiel. Un juego propuesto no la tiene. Pasan a ser opcionales con una regla en la base: solo pueden faltar si el juego es un aporte de la comunidad (`from_community`). La interfaz muestra "Todavía sin reseña del editor" y la puntuación de la comunidad. Ezequiel puede escribir su reseña después con el formulario de edición.
- **El aviso es dentro del sitio:** la página `/aportes` lista las propuestas propias con su estado y, si se rechazó, el motivo. No hay correo (es un no objetivo del diseño).
- **Una propuesta rechazada se puede corregir:** al editarla vuelve a `pending` y se borra el motivo. Una aprobada ya no la edita su autor (solo el admin).
- **Motivo de rechazo obligatorio**, de 5 a 500 caracteres.
- **Título repetido:** si ya existe un juego con ese título (publicado o propio), se avisa "Ese juego ya está en el sitio" en vez de un error.
- **Se reconoce a quien propuso:** la ficha dice "Propuesto por @usuario".
- **Más de un admin:** el panel lo puede usar cualquier admin. Promover a otra persona sigue siendo a mano (`update public.profiles set role = 'admin' where id = ...`); una pantalla para eso queda fuera de esta fase.
- **Reportes:** motivos fijos (`ilegal`, `sexual`, `spam`, `derechos`, `otro`) más un detalle opcional; una persona reporta un contenido una sola vez. Quien modera marca el reporte como resuelto o descartado; borrar o rechazar el contenido se hace con las herramientas que ya existen.
- **Reglas de la comunidad:** yo redacto un primer borrador en `/reglas` con lo que Ezequiel indicó; él lo corrige antes de publicar la fase.

## Revisión de casos que el spec no dice
- Un juego pendiente o rechazado no aparece para nadie más: ni en el listado, ni por la dirección directa, ni en el sitemap, ni en los buscadores, ni para reseñarlo o elegirlo de favorito.
- Subir una portada en la carpeta de otra persona, con extensión rara o de más de 5 MB: la base o la acción lo rechazan con un mensaje claro.
- Intentar publicarse uno mismo la propuesta o cambiar su estado: la base lo rechaza (permisos por columna).
- Reportar dos veces el mismo contenido: la segunda vez dice "Ya lo reportaste".
- Un juego pendiente sin portada: se puede proponer; la portada es opcional.

---

### Tarea 21: Base de datos de propuestas y portadas de usuarios — hecha

**Archivos**
- Crear: `supabase/migrations/20261202120000_game_proposals.sql`, `supabase/tests/database/rls_proposals.test.sql` (36 pruebas)

**Interfaces**
- Produce: `games.status text not null default 'published'` (`pending`/`published`/`rejected`), `from_community boolean not null default false`, `proposed_by uuid`, `proposed_at`, `reviewed_by`, `reviewed_at`, `rejection_reason`; `rating` y `review_body` opcionales solo si `from_community` es verdadero (no se usa `proposed_by` para esto porque pasa a nulo si la persona borra su cuenta).

- [ ] Paso 1: tests pgTAP. Anónimo y otras personas ven solo `published`; la autora ve sus propuestas en cualquier estado; un admin ve todo. Una persona crea propuestas `pending` a su nombre y no puede crearlas `published` ni a nombre de otra. Edita su propuesta solo en `pending` o `rejected` (al editar un rechazado vuelve a `pending` y sin motivo) y no puede cambiar `status`, `proposed_by` ni los campos de revisión. Solo un admin aprueba, rechaza (con motivo) o borra lo publicado; la autora puede retirar su propuesta mientras no esté publicada. En los juegos del editor, `rating` y `review_body` siguen siendo obligatorios. Reseñas y favoritos solo sobre juegos `published`. Storage: escribir solo en `users/<su id>/` y solo imágenes; leer público.
- [ ] Paso 2: correr `npx supabase test db`. Esperado: falla.
- [ ] Paso 3: migración con columnas, check, políticas y permisos por columna; los juegos existentes quedan `published`; la vista `game_rating_stats` sigue igual.
- [ ] Paso 4: todo en verde, también las pruebas anteriores.
- [ ] Paso 5: commit.

### Tarea 22: Lógica de propuestas

**Archivos**
- Crear: `src/lib/proposals/{schema,types,queries,actions}.ts` y sus tests.

**Interfaces**
- Produce: `proposalInputSchema` (título, estudio, año, plataformas, géneros y `rights_confirmed: true`), `proposeGame(formData): Promise<ProposalResult>`, `updateProposal(id, formData)`, `listMyProposals(): Promise<Proposal[]>`.
- Consume: `getCurrentUser()`, `slugify`/`uniqueSlug`, `validateCover` de `src/lib/games`.

- [ ] Paso 1: tests. Validación (sin `rights_confirmed` falla; límites iguales a los del formulario del admin); sin sesión no escribe; título repetido da "Ese juego ya está en el sitio"; portada de más de 5 MB o de tipo no permitido se rechaza antes de subir; la portada se sube a `users/<id>/`; editar una propuesta aprobada se rechaza.
- [ ] Paso 2: correr `npm test`. Esperado: falla.
- [ ] Paso 3: implementar siguiendo el patrón de `src/lib/games/actions.ts` (zod, errores por campo, reintento de slug ante conflicto).
- [ ] Paso 4: tests, lint y typecheck en verde.
- [ ] Paso 5: commit.

### Tarea 23: Interfaz para proponer y ver "Mis aportes"

**Archivos**
- Crear: `src/app/aportes/{page,nuevo/page,[id]/editar/page}.tsx`, `src/components/proposals/{proposal-form,proposal-list}.tsx`
- Modificar: `src/app/perfil/page.tsx` (enlace a "Mis aportes"), `src/components/layout/footer.tsx` (enlace a reglas)

- [ ] Paso 1: tests de componentes. La lista muestra estado en palabras ("Pendiente", "Publicado", "Rechazado") y el motivo solo en rechazados, con enlace a corregir; el formulario pide confirmar derechos y enlaza a `/reglas`; sin propuestas invita a proponer.
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: páginas con cascarón estático y datos dentro de `<Suspense>`; sin sesión llevan a `/login`.
- [ ] Paso 4: tests, e2e (`/aportes` pide iniciar sesión) y prueba manual.
- [ ] Paso 5: commit.

### Tarea 24: Juegos sin reseña del editor en la interfaz pública

**Archivos**
- Modificar: `src/lib/games/{types,queries,schema}.ts`, `src/components/games/{game-card,game-form}.tsx`, `src/app/juegos/[slug]/page.tsx`, `src/app/sitemap.ts`, y los tests que los cubren.

- [ ] Paso 1: tests. La tarjeta de un juego sin puntuación del editor no muestra insignia vacía; la ficha dice "Todavía sin reseña del editor", muestra "Propuesto por @usuario" y no genera datos estructurados de reseña; el formulario del admin exige puntuación y reseña salvo en juegos propuestos.
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: ajustar tipos (`rating: number | null`, `review_body: string | null`) y vistas.
- [ ] Paso 4: tests, lint, typecheck y build en verde; revisar a mano un juego propuesto y uno del editor.
- [ ] Paso 5: commit.

### Tarea 25: Panel de moderación de propuestas

**Archivos**
- Crear: `src/app/admin/propuestas/page.tsx`, `src/components/admin/{proposal-review-card}.tsx`, `src/lib/proposals/moderation.ts` y tests.

**Interfaces**
- Produce: `approveProposal(id)`, `rejectProposal(id, reason)`; ambas llaman a `requireAdmin()` y guardan `reviewed_by` y `reviewed_at`.

- [ ] Paso 1: tests. Sin ser admin no hacen nada; rechazar sin motivo o con motivo corto falla; aprobar pasa a `published` y registra quién; rechazar pasa a `rejected` con el motivo.
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: panel con la cola de pendientes (portada grande, datos, quién propuso, botones Aprobar y Rechazar con motivo) y acceso desde el panel actual; el admin puede reemplazar la portada usando el formulario de edición ya existente.
- [ ] Paso 4: tests y prueba manual con dos cuentas.
- [ ] Paso 5: commit.

### Tarea 26: Reportes

**Archivos**
- Crear: `supabase/migrations/20261202130000_reports.sql`, `supabase/tests/database/rls_reports.test.sql`, `src/lib/reports/*`, `src/components/reports/report-button.tsx`, `src/app/admin/reportes/page.tsx`
- Modificar: ficha del juego y lista de reseñas (botón "Reportar").

- [ ] Paso 1: tests pgTAP (una persona reporta un contenido una sola vez; solo ve y crea los suyos; solo un admin ve todos y los resuelve; no se puede reportar contenido inexistente) y de Vitest (motivos válidos, detalle de hasta 500 caracteres, sin sesión no escribe, el segundo reporte dice "Ya lo reportaste").
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: tabla `reports(id, reporter_id, target_type, target_id, reason, details, status, created_at, resolved_by, resolved_at)` con `unique (reporter_id, target_type, target_id)`; botón con motivo y detalle; panel con la lista y las acciones "Resuelto" y "Descartar".
- [ ] Paso 4: todo en verde y prueba manual.
- [ ] Paso 5: commit.

### Tarea 27: Reglas de la comunidad y cierre de la fase

**Archivos**
- Crear: `src/app/reglas/page.tsx`, `docs/decisiones/0010-aportes-y-moderacion.md`
- Modificar: `docs/ROADMAP.md`, `README.md`, enlaces a `/reglas` en el pie y los formularios; `e2e/smoke.spec.ts`.

- [ ] Paso 1: prueba de humo: `/reglas` carga y tiene los apartados esperados.
- [ ] Paso 2: borrador de las reglas (flexibles, con lo indicado sobre portadas) para que Ezequiel lo corrija; nota 0010; roadmap y README.
- [ ] Paso 3: recorrido manual completo con dos cuentas: proponer, ver pendiente, rechazar con motivo, corregir, aprobar, reportar y resolver.
- [ ] Paso 4: commit y push; confirmar deploy y que las migraciones estén en la base real.

## Review Focus
- Juego pendiente o rechazado visible por dirección directa, sitemap, búsqueda, reseñas o favoritos: debe ser 404 o ausente (pgTAP y e2e).
- Portada subida a la carpeta de otra persona, de más de 5 MB o de un tipo no permitido: rechazada con mensaje claro.
- Una persona que se publica sola su propuesta o cambia su estado: la base lo rechaza.
- Rechazo sin motivo o con motivo vacío: no se permite.
- Título repetido o reporte repetido: mensaje claro, no un error 500.

## Autorrevisión
- Cobertura del diseño (secciones 5 y 7, fase 5): proponer juegos y portadas (22 y 23), moderación con aprobar, rechazar y editar (25), reportes (26), reglas (27); datos de la sección 8 (21 y 26).
- Nombres consistentes: `status`, `from_community`, `proposed_by`, `rejection_reason`, `proposeGame`, `updateProposal`, `approveProposal`, `rejectProposal`, `listMyProposals`.
- Riesgo principal: la Tarea 24 toca superficies públicas ya terminadas; por eso va aparte y con su propio build y revisión visual.
