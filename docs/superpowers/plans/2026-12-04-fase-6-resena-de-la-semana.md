# Fase 6: reseña de la semana. Plan de implementación

> Para quien ejecute: tareas con casillas (`- [ ]`). Método de siempre: tests primero (paso A), código después (paso B), verificación con `npm run lint`, `typecheck`, `test`, `build`, `e2e` y `npx supabase test db`. Un commit por tarea, formato `tipo: mensaje`.

**Objetivo:** que cada semana la comunidad vote la mejor reseña, que la ganadora quede fija y que se vea destacada en la portada y en la ficha de su juego.

**Arquitectura:** una tabla nueva, `review_votes` (un voto por persona y por semana), y una vista, `weekly_winners`, que calcula la ganadora de cada semana ya terminada. Las reglas de votación las exige la base con un trigger, no solo la interfaz. No hay cron ni cierre que ejecutar: pasado el domingo, la ganadora aparece sola, y si la ganadora se borra pasa a ser la segunda más votada.

**Stack:** Next.js 16 (cacheComponents), Supabase (RLS, funciones SQL, pgTAP), zod 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-30-comunidad-design.md` (secciones 4, 5, 6 y 8).

## Restricciones globales
- Textos de la interfaz en español rioplatense (voseo).
- Semana = lunes a domingo en hora de `America/Argentina/Buenos_Aires`.
- Hace falta sesión para votar; un voto por persona y por semana; no se puede votar la propia reseña; solo compiten las reseñas escritas esa semana.
- Desempate: gana la reseña más antigua. Sin votos no hay ganadora esa semana.
- Lo que se puede hacer lo decide la base de datos (RLS y triggers), nunca solo la interfaz.
- Toda acción de servidor llama ella misma a `getCurrentUser()`.
- Estilo glass, fuentes y fondo ya definidos.

## Decisiones de Ezequiel (2026-12-05)
1. **El voto es definitivo:** no se cambia ni se quita.
2. **Si se borra la reseña que ganaba, gana la segunda más votada.**
3. Sin respuesta explícita al resto, sigo con mis propuestas: conteo oculto hasta el cierre, sin antigüedad mínima de cuenta, y `/semana` enlazada desde la portada y el pie (no desde la cabecera).

## Decisiones mías (para que las revises)
1. **Cuántos votos se ven: ninguno hasta el cierre.** Durante la semana cada persona ve solo su propio voto; el conteo se publica al cerrar. Motivo: evita que la gente vote por la que ya va ganando, y no hace falta exponer la tabla de votos. Alternativa: mostrar el conteo en vivo (más emocionante, más efecto arrastre).
2. ~~Cambiar el voto~~ (reemplazada por tu decisión: el voto es definitivo; no hay política de update ni de delete).
3. **Sin antigüedad mínima de cuenta por ahora.** La comunidad es chica y exigir días de antigüedad la dejaría sin votos. La defensa contra cuentas falsas es: sesión con GitHub, un voto por semana y no votar lo propio. Queda anotado como riesgo en el ADR; si aparecen abusos, se agrega una condición en el trigger.
4. **Qué reseñas compiten:** las de la semana en curso, de juegos publicados, que tengan texto (todas lo tienen; el cuerpo es obligatorio). Editar una reseña no la saca de la competencia ni reinicia sus votos.
5. **Dónde se vota:** en `/semana` (lista de candidatas de la semana con botón "Votar") y también con un botón en la reseña dentro de la ficha del juego, si es de esta semana. No hay botón en reseñas de semanas pasadas.
6. **Ganadora calculada, no guardada** (por tu decisión de que gane la segunda): la vista `weekly_winners` se arma con los votos de semanas cerradas; borrar una reseña borra sus votos y el resultado se recalcula solo. Lo mismo si su juego deja de estar publicado. Costo: el historial refleja siempre el estado actual. La Fase 7 (insignias) tendrá que guardar su propia copia al entregar una insignia.
7. **Sin tarea de cierre:** como la ganadora se calcula, no hay `close_weeks()` ni escrituras al visitar la página. Es más simple y no puede fallar a medias.
8. **Una ganadora global por semana** (decisión tuya del spec), con empate resuelto por la reseña más antigua.
9. **Ver quién ganó antes:** `/semana` muestra también el historial de ganadoras (semana, reseña, juego, autor, votos).
10. **Las insignias por ganar** son la Fase 7: acá solo queda guardada la ganadora; la fase 7 se engancha a `weekly_winners`.

## Revisión de casos que el spec no dice
- Votar a las 23:59 del domingo y que el cierre ocurra a las 00:00: el trigger compara contra la semana actual en el momento del insert; el voto del domingo cuenta, el del lunes ya es de otra semana.
- Un voto a una reseña de una semana pasada, o a una reseña inexistente o de un juego no publicado: lo rechaza la base.
- Votar dos veces la misma semana: la segunda dice "Ya votaste esta semana"; no se puede cambiar.
- Votar con dos pestañas a la vez: la restricción única de la base deja pasar solo una.
- Persona que borra su cuenta o reseña: sus votos y los votos a su reseña se borran en cascada, y la ganadora de esa semana se recalcula.
- Semana sin reseñas o sin votos: la vista no devuelve fila; la portada sigue mostrando la última anterior o el texto de invitación si nunca hubo ninguna.
- Dos reseñas empatadas con distinta antigüedad: gana la de `created_at` más viejo; si fuera idéntico, la de `id` menor (resultado estable).
- Dos visitas simultáneas después del domingo: no pasa nada, no hay escritura.
- Cuenta administradora: puede votar como cualquiera; no puede votar su propia reseña.

---

### Tarea 31: Base de datos de votos y ganadoras

**Archivos**
- Crear: `supabase/migrations/20261204120000_weekly_votes.sql`, `supabase/tests/database/rls_weekly_votes.test.sql` (32 pruebas)

**Interfaces**
- Produce: `public.week_start(ts timestamptz) returns date`; tabla `public.review_votes(id, voter_id default auth.uid(), review_id, week_start, created_at)` con `unique (voter_id, week_start)`; vista `public.weekly_winners(week_start, review_id, vote_count)` solo de semanas terminadas.
- Errores del trigger: `RV001` voto propio, `RV002` reseña de otra semana, `RV003` reseña inexistente o de juego no publicado.

- [ ] Paso 1: tests pgTAP (ya escritos). Paso 2: `npx supabase test db` falla. Paso 3: migración. Paso 4: todo en verde. Paso 5: commit.

### Tarea 32: Lógica de votos y cierre

**Archivos**
- Crear: `src/lib/votes/{types,schema,actions,queries}.ts` y sus tests.

**Interfaces**
- Produce: `castVote(reviewId: string): Promise<VoteResult>`, `getMyVote(): Promise<{ review_id: string } | null>`, `listWeekCandidates(): Promise<Candidate[]>` (reseñas de la semana de juegos publicados, con juego y autor, sin conteo), `getFeaturedReview(): Promise<Winner | null>`, `listWinners(limit = 12): Promise<Winner[]>`; tipos `VoteResult`, `Candidate`, `Winner` (semana, votos, reseña, juego, autor).
- Consume: `getCurrentUser()`, cliente de Supabase del servidor.

- [ ] Paso 1: tests. Sin sesión no vota; un `reviewId` que no es UUID se rechaza antes de ir a la base; la violación única se traduce a "Ya votaste esta semana"; los errores del trigger se traducen a mensajes claros ("No podés votar tu propia reseña", "Esa reseña ya no compite"); `getFeaturedReview` ignora ganadoras con reseña borrada y devuelve `null` si no hay; revalida `/`, `/semana`.
- [ ] Paso 2: `npm test`. Esperado: falla.
- [ ] Paso 3: implementar con el patrón de `src/lib/reports` (zod, `getCurrentUser()` dentro de la acción, mensajes en español).
- [ ] Paso 4: tests, lint y typecheck en verde.
- [ ] Paso 5: commit.

### Tarea 33: Página `/semana` y botón de voto

**Archivos**
- Crear: `src/app/semana/page.tsx`, `src/components/votes/{vote-button,candidate-list,winner-history}.tsx`
- Modificar: `src/components/games/review-list.tsx` (botón de voto en reseñas de la semana), `src/app/sitemap.ts`, `e2e/smoke.spec.ts`

- [ ] Paso 1: tests de componentes. El botón dice "Votar", "Tu voto" (sin opción de quitarlo) o no aparece (reseña propia, semana pasada, sin sesión: invita a iniciar sesión); la lista de candidatas marca la votada y no muestra conteos; el historial muestra semana, juego, autor y votos, y un estado vacío; e2e: `/semana` carga con su título, sin sesión pide iniciar sesión para votar, aparece en el sitemap.
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: cascarón estático y datos dentro de `<Suspense>` con `await connection()`.
- [ ] Paso 4: tests, e2e, lint, typecheck, build y prueba manual con dos cuentas.
- [ ] Paso 5: commit.

### Tarea 34: Reseña destacada en la portada y en la ficha

**Archivos**
- Crear: `src/components/votes/featured-review.tsx`
- Modificar: `src/app/page.tsx` (la tarjeta "Reseña de la semana" pasa de "Próximamente" a disponible con enlace a `/semana`, y se suma el bloque destacado), `src/components/games/review-list.tsx` (marca "Reseña de la semana" si ganó alguna), `src/components/layout/footer.tsx` (enlace "Reseña de la semana"), pruebas.

- [ ] Paso 1: tests. El bloque destacado muestra juego, autor, extracto y semana; sin ganadora muestra la invitación a votar; en la ficha la reseña ganadora lleva la marca; e2e: la portada muestra el bloque o la invitación.
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: componente async dentro de `<Suspense>` en la portada (la portada sigue con cascarón estático).
- [ ] Paso 4: tests, lint, typecheck, build y e2e; mirar en claro, oscuro y a 375 px.
- [ ] Paso 5: commit.

### Tarea 35: Reglas, documentación y hoja de ruta

**Archivos**
- Modificar: `src/app/reglas/page.tsx` (apartado "Reseña de la semana"), `docs/ROADMAP.md`, `README.md`, y las pruebas de `/reglas`.
- Crear: `docs/decisiones/0011-resena-de-la-semana.md` (cierre al visitar vs cron vs manual, votos ocultos hasta el cierre, riesgos de cuentas falsas).

- [ ] Paso 1: test e2e: `/reglas` tiene el apartado "Reseña de la semana".
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: redactar texto (un voto por semana, no la propia, gana la más votada y la más antigua desempata, votos visibles al cierre) y ADR; marcar la Fase 6 como hecha.
- [ ] Paso 4: todo en verde.
- [ ] Paso 5: commit.
