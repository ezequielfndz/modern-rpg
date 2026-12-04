# 0010: Aportes de la comunidad y moderación

Fecha: 2026-12-04. Estado: aceptada. Fase 5 del [diseño de comunidad](../superpowers/specs/2026-11-30-comunidad-design.md).

## Contexto
Cualquier persona con cuenta puede proponer juegos y portadas. Como las imágenes tienen derechos y el contenido puede ser ilegal o inapropiado, todo pasa por aprobación de un administrador. Esta nota fija cómo se guarda, quién puede qué y qué se descartó.

## Decisiones
- **Una sola tabla `games`** con `from_community`, `status` (`pending`, `published`, `rejected`), `proposed_by`, `proposed_at`, `reviewed_by`, `reviewed_at` y `rejection_reason`. Los juegos del editor son `published` por defecto, así que nada anterior cambia.
- **Visibilidad por RLS, no por código.** Solo se ven los publicados, las propias propuestas y, para el admin, todo. Así un pendiente no sale por la dirección directa, el listado, el sitemap, las reseñas ni los favoritos aunque el código se olvide de filtrarlo. `reviews` y `favorite_games` exigen un juego publicado.
- **Quien propone no puede publicarse solo.** Puede crear una propuesta `pending`, editarla mientras no esté publicada y borrarla si está pendiente o rechazada. No puede tocar `status`, `rejection_reason` ni la reseña del editor (comprobado con pgTAP).
- **Rechazo con motivo obligatorio** (5 a 500 caracteres, exigido en la base y en el código). Se avisa dentro del sitio, en «Mis aportes», sin correo. Corregir un rechazo la devuelve a `pending`.
- **Se puede tener varias propuestas a la vez.** Un título repetido (mismo slug) da «Ese juego ya está en el sitio», incluso si choca con una propuesta pendiente que la persona no ve.
- **Portadas:** JPG, PNG o WebP de hasta 5 MB, subidas a `users/<id>/` (solo en la carpeta propia), con una casilla obligatoria de derechos. El bucket sigue siendo público, pero una portada pendiente solo se conoce por su dirección.
- **Reseña del editor opcional** solo en juegos de la comunidad (`games_editor_fields_required`). Un juego sin puntaje no genera datos estructurados, no entra al sitemap y lleva `noindex`.
- **Moderación:** cualquier admin aprueba o rechaza; la promoción a admin es un cambio manual en la base. Las acciones solo actúan sobre propuestas aún pendientes, así dos admins no se pisan, y guardan quién y cuándo.
- **Reportes** (`reports`): juegos y reseñas, cinco motivos (ilegal, sexual, spam, derechos, otro), un reporte por persona y contenido, detalle opcional de hasta 500 caracteres. Cada persona ve los suyos, el admin todos, nadie los borra. Un disparador comprueba que el contenido exista y que quien reporta pueda verlo.
- **Reglas flexibles** en `/reglas`, enlazadas desde el formulario y el pie. Es un texto que se puede ajustar sin tocar la lógica.

## Qué se descartó
- **Una tabla aparte para propuestas:** obliga a copiar el juego al aprobar y a duplicar consultas y permisos.
- **Publicar primero y moderar después:** riesgo legal con las imágenes.
- **Aviso por correo:** infraestructura extra; alcanza con «Mis aportes».
- **Borrar contenido desde el panel de reportes:** queda para una mejora; hoy el admin puede usar «Eliminar» en cada reseña.
- **Reputación o auto-aprobación de usuarios de confianza:** no hay suficiente comunidad para justificarlo.

## Cómo se verifica
- `rls_proposals.test.sql` (36 pruebas) y `rls_reports.test.sql` (33), con `npx supabase test db`.
- Vitest: lógica de `src/lib/proposals` y `src/lib/reports`, y los componentes de aportes, moderación y reportes.
- Pruebas de humo (`npm run e2e`): las pantallas de aportes y de administración piden iniciar sesión; `/reglas` carga y está en el sitemap.
- Recorrido manual con dos cuentas: proponer, rechazar con motivo, corregir, aprobar, reportar y resolver.
