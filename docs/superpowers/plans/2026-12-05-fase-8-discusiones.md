# Fase 8: discusiones y sugerencias. Plan de implementación

> Para quien ejecute: tareas con casillas (`- [ ]`). Método de siempre: tests primero (paso A), código después (paso B), verificación con `npm run lint`, `typecheck`, `test`, `build`, `e2e` y `npx supabase test db`. Un commit por tarea, formato `tipo: mensaje`.

**Objetivo:** que las personas registradas tengan un espacio tipo foro para preguntar, compartir consejos y guías y debatir sobre videojuegos y sobre el sitio, y un espacio de sugerencias para mejorar Modern RPG; con límites anti-spam y moderación por reportes.

**Arquitectura:** dos tablas, `threads` (hilos) y `thread_replies` (respuestas), con RLS y triggers que imponen las reglas (límites por día, hilos cerrados, juego publicado). Un hilo es una **discusión** (con categoría y, opcionalmente, un juego) o una **sugerencia** (con estado que cambia el administrador). La moderación reutiliza los reportes: se amplía `reports` a hilos y respuestas, y el administrador oculta, cierra o borra desde las pantallas existentes. Los spoilers se tapan con un componente que no pone el texto en la página hasta que se pide.

**Tech Stack:** Next.js 16 (cacheComponents), Supabase (RLS, triggers, pgTAP), zod 4, Vitest, Playwright.

## Restricciones globales
- Textos en español rioplatense (voseo). Todo el contenido de las personas se muestra como **texto plano**: sin HTML, sin Markdown y con los enlaces como texto no clicable.
- Solo con sesión se crea contenido; leer es público. Quién puede qué lo decide la base (RLS y triggers), no solo la interfaz.
- Sin mensajes privados, menciones, imágenes, notificaciones por correo ni edición de mensajes ajenos: se empieza chico para no cargar la moderación.
- Estilo ya definido (glass, Metamorphous, Alegreya Sans); contraste mínimo 4.5:1 para texto y 3:1 para controles; sin desborde a 375 px.
- Las páginas de hilos llevan `robots: noindex` hasta que la moderación esté probada, igual que los perfiles.

## Decisiones tuyas que necesito
Te dejo una **propuesta** para cada una; con decir «ok» alcanza.

1. **Categorías de discusión:** General, Preguntas, Guías y consejos. Una discusión puede asociarse a un juego (opcional) y entonces aparece también en la ficha de ese juego. Las **sugerencias** son un espacio aparte (`/sugerencias`).
2. **Límites por persona (ventana de 24 horas):** 3 hilos nuevos y 20 respuestas. Se pueden ajustar sin tocar código de pantallas.
3. **Quién puede borrar:** cada persona puede **borrar** sus propios hilos y respuestas (se borra el hilo con sus respuestas). **Editar**: propongo no permitirlo en esta fase (menos moderación y menos casos raros); quien se equivoca borra y vuelve a publicar. ¿Preferís edición durante 15 minutos con marca «editado»?
4. **Sugerencias:** cada una tiene un estado que cambia solo el administrador (Pendiente, En estudio, Hecha, Descartada) y se pueden filtrar por estado. **Sin votos de apoyo** por ahora; si se quiere, es una fase corta después.
5. **Insignia nueva «Voz de la comunidad»:** se gana abriendo 1 discusión y escribiendo 5 respuestas visibles. Desbloquea el fondo «Taberna» (maderas y ámbar, suave). Va en la última tarea.
6. **Enlaces:** se muestran como texto (la gente puede copiarlos) y no son clicables. Reduce el spam y los engaños; si más adelante se quiere, se hace con confirmación.

## Decisiones mías (para que las revises)
1. **Una sola tabla de hilos para discusiones y sugerencias** (`threads.kind`), así comparten límites, moderación, reportes y pantallas. Las diferencias (categoría, juego, estado) son columnas con reglas de coherencia en la base.
2. **Spoilers:** la casilla «Contiene spoilers» existe en hilos y respuestas. El **título nunca se tapa** (la regla de `/reglas` pide títulos sin spoilers) y el texto se muestra solo tras pulsar «Mostrar spoilers». El texto tapado no está en el HTML (lo entrega un componente de cliente al pulsar), así que tampoco lo leen los lectores de pantalla sin que la persona lo pida.
3. **Límites con trigger, no con interfaz:** un trigger antes de insertar cuenta lo publicado en las últimas 24 horas y rechaza con código (`TH001` hilos, `TH002` respuestas). El mismo trigger exige juego publicado (`TH004`) y hilo abierto (`TH003`). Sin captcha: el límite por cuenta más el reporte alcanzan a esta escala.
4. **Moderación sin pantallas nuevas grandes:** `reports.target_type` suma `thread` y `reply`. En `/admin/reportes` el administrador, además de resolver o descartar, puede **ocultar** o **cerrar** el hilo. Un hilo oculto desaparece para todos menos para el administrador; una respuesta oculta **desaparece** para el público (decisión tomada al hacer la tarea 44: mostrar un cartel «oculta por moderación» obligaría a exponer la fila, y es más seguro que no salga nada).
5. **Orden:** hilos por última actividad (la respuesta más reciente los sube); respuestas por antigüedad. Paginación de 20 hilos por página con `?pagina=N`. Respuestas: las primeras 100 por hilo en esta fase (un hilo no debería pasar de ahí; si pasa, se agrega paginación).
6. **Invitar:** enlace «Comunidad» en la cabecera, banda de invitación en la portada, sección en la ficha de cada juego («Discusiones de este juego» con las 3 últimas y un botón para abrir una) y enlace en el pie.
7. **Nada de notificaciones:** quien abre un hilo vuelve a mirar; las notificaciones (y el correo que piden) quedan para cuando se decida el registro con email.

## Casos que el spec no dice
- Sin sesión: se lee todo y se ve «Iniciá sesión para participar» en lugar de los formularios.
- Hilo cerrado: se lee, no admite respuestas nuevas y lo dice. El administrador puede reabrirlo.
- Hilo oculto: da «no encontrado» para el público; el administrador lo ve con una marca.
- Juego asociado que se despublica: el hilo queda, sin enlace al juego.
- Persona suspendida o cuenta borrada: sus hilos y respuestas se borran con la cuenta (cascada), igual que sus reseñas.
- Respuesta a un hilo que se borra mientras se escribe: error claro y no se pierde el texto en el formulario.
- Quien no es administrador y prueba cerrar, ocultar o cambiar el estado: no cambia nada (la base no le deja ver filas para actualizar).
- Texto muy largo o vacío: validación en la interfaz y en la base (título 3 a 120; hilo 10 a 5000; respuesta 1 a 3000).
- Dos respuestas casi simultáneas que pasan el límite: el trigger bloquea la que excede, aunque lleguen juntas.
- Reportar dos veces el mismo contenido: ya está resuelto (una vez por persona y contenido).

---

### Tarea 44: Base de datos de hilos y respuestas
**Archivos:** `supabase/migrations/20261207120000_threads.sql`, `supabase/tests/database/rls_threads.test.sql`
**Produce:** `public.threads(id, author_id default auth.uid(), kind 'discusion'|'sugerencia', category 'general'|'pregunta'|'guia' (null en sugerencias), game_id null, title, body, spoiler, status 'pendiente'|'en_estudio'|'hecha'|'descartada' (solo sugerencias), closed, hidden, created_at, last_activity_at)` y `public.thread_replies(id, thread_id, author_id, body, spoiler, hidden, created_at)`; errores `TH001` a `TH004`.
- [ ] Tests pgTAP: lectura pública sin ocultos; el administrador ve todo; insertar solo a nombre propio y con las columnas permitidas; coherencia de `kind`, `category` y `status`; límites (3 hilos y 20 respuestas en 24 horas, y que pasadas las 24 horas se puede de nuevo); hilo cerrado, oculto o de juego no publicado; la persona borra lo suyo y no lo ajeno; solo el administrador cambia `closed`, `hidden` y `status`; una respuesta sube `last_activity_at`; borrar la cuenta borra sus hilos.
- [ ] `npx supabase test db` falla; migración; todo en verde.

### Tarea 45: Reportes de hilos y respuestas
**Archivos:** `supabase/migrations/20261207130000_reports_threads.sql`, `supabase/tests/database/rls_reports_threads.test.sql`
- [ ] Tests: se puede reportar un hilo o respuesta visibles, no uno oculto ni inexistente, una sola vez por persona; los tipos viejos siguen funcionando.
- [ ] Migración: amplía el `check` de `target_type` y `reports_check_target` (security invoker, como ahora).

### Tarea 46: Lógica de hilos (`src/lib/threads`)
**Archivos:** `types.ts`, `schema.ts`, `queries.ts`, `actions.ts` y sus tests.
**Produce:** `listThreads({ kind, category?, gameSlug?, status?, page })`, `getThread(id)`, `listReplies(threadId)`, `listGameThreads(gameId, limit)`, `createThread`, `createReply`, `deleteThread`, `deleteReply`; mensajes en español para `TH001` a `TH004` y para texto inválido.
- [ ] Tests con Supabase simulado, como en votos: sin sesión no escribe, zod rechaza título/cuerpo fuera de rango, el cliente manda solo los campos permitidos, errores traducidos, `revalidatePath` correctos.

### Tarea 47: Lectura (lista, hilo, spoilers, ficha del juego)
**Archivos:** `src/app/discusiones/page.tsx`, `src/app/discusiones/[id]/page.tsx`, `src/components/threads/*` (lista, tarjeta de hilo, respuesta, `SpoilerGate`), sección en la ficha del juego.
- [ ] Tests de componentes: la lista muestra categoría, juego, cantidad de respuestas y última actividad; filtros por categoría y juego; paginación; el hilo cerrado y el oculto se ven como corresponde; `SpoilerGate` no pone el texto en el HTML hasta pulsar; el contenido de personas se escapa; sin desborde a 375 px.

### Tarea 48: Escritura (nuevo hilo y responder)
**Archivos:** `src/app/discusiones/nuevo/page.tsx`, `src/components/threads/{thread-form,reply-form}.tsx`
- [ ] Tests: formularios con etiquetas, contador de caracteres, casilla de spoilers, errores visibles y accesibles, el texto no se pierde si falla, sin sesión redirige a `/login` y vuelve; botón «Borrar» solo en lo propio, con confirmación; botón «Reportar» en hilos y respuestas ajenos (reutiliza el de reseñas).

### Tarea 49: Sugerencias
**Archivos:** `src/app/sugerencias/page.tsx`, `src/components/threads/suggestion-*.tsx`
- [ ] Tests: lista con estado visible (texto y color, no solo color) y filtro por estado; formulario de sugerencia; el administrador cambia el estado desde la tarjeta y el resto de las personas no ve ese control.

### Tarea 50: Moderación en el panel
**Archivos:** cambios en `/admin/reportes` y en las acciones de moderación.
- [ ] Tests: un reporte de hilo o respuesta muestra el contenido y un enlace; acciones «Ocultar», «Cerrar» y «Resolver»; solo el administrador; el hilo oculto desaparece para el público y no para el administrador.

### Tarea 51: Invitaciones, reglas y condiciones
**Archivos:** cabecera, portada, pie, `sitemap`, `/reglas`, `/terminos`, `/privacidad`.
- [ ] Tests: el enlace «Comunidad» en la cabecera sin romper el diseño de 375 px; banda de invitación en la portada; `/reglas` con el apartado «Discusiones y sugerencias» (temas, spoilers, spam, sin enlaces, qué se oculta); términos y privacidad mencionan el contenido publicado por las personas; e2e de lectura pública.

### Tarea 52: Insignia «Voz de la comunidad» y cierre de la fase
**Archivos:** migración `20261207140000_badge_voz.sql` (insignia, fondo «Taberna», regla en `award_badges()`), `src/lib/badges` (fondo + estilo con prueba de contraste), ícono, ADR 0014, ROADMAP y README.
- [ ] Tests pgTAP de la regla (1 discusión + 5 respuestas visibles, no cuentan ocultas ni sugerencias) y de que `award_badges()` sigue repetible; tests del fondo y del ícono; documentación.

---

## Orden y qué pruebo yo
Las tareas 44 y 45 las valido en mi Postgres de pruebas con tus mismas pruebas; las de código, con mi entorno de Vitest. Lo que no puedo ver es la pantalla: eso lo mirás vos en `npm run dev` (claro, oscuro, 375 px).
