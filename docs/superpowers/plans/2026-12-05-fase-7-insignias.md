# Fase 7: insignias y personalización. Plan de implementación

> Para quien ejecute: tareas con casillas (`- [ ]`). Método de siempre: tests primero (paso A), código después (paso B), verificación con `npm run lint`, `typecheck`, `test`, `build`, `e2e` y `npx supabase test db`. Un commit por tarea, formato `tipo: mensaje`.

**Objetivo:** que las personas ganen insignias por lo que hacen en el sitio, y puedan elegir una insignia destacada y un fondo para su perfil público.

**Arquitectura:** un catálogo de insignias en la base (`badges`, con datos iniciales) y una tabla `user_badges` con lo que cada persona ganó. Una función SQL repetible, `award_badges()`, calcula qué insignias corresponden a partir de los datos existentes y agrega las que faltan; se ejecuta cuando alguien abre un perfil o `/semana`. Las insignias ganadas no se quitan. Cada insignia puede desbloquear un fondo. La persona elige insignia y fondo en `/perfil`; la base verifica que sean suyos.

**Tech Stack:** Next.js 16 (cacheComponents), Supabase (RLS, funciones SQL, pgTAP), zod 4, Vitest, Playwright, SVG propios.

**Spec:** `docs/superpowers/specs/2026-11-30-comunidad-design.md` (secciones 3, 5, 6, 8).

## Restricciones globales
- Textos en español rioplatense (voseo).
- Las insignias y fondos son **solo cosméticos**: no dan permisos ni ventajas.
- Todo arte (íconos, fondos) es original: formas geométricas en SVG y degradados propios, sin personajes ni logos de juegos.
- Quién puede qué lo decide la base (RLS y triggers), no solo la interfaz.
- Las insignias y el perfil son públicos; no se guardan datos nuevos sobre la persona más allá de qué insignias ganó.
- Estilo ya definido (glass, Metamorphous, Alegreya Sans); contraste mínimo 4.5:1 para texto y 3:1 para controles, también sobre los fondos.

## Decisiones tuyas que necesito (el catálogo lo definís vos, según el spec)
Te dejo una **propuesta** para que corrijas, saques o agregues:

| Insignia | Se gana por | Fondo que desbloquea |
|---|---|---|
| Primera reseña | Publicar tu primera reseña | Brasas (degradado cálido) |
| Cronista | Publicar 5 reseñas | Bosque (verdes, hojas geométricas) |
| Cartógrafa o cartógrafo | Tener 1 juego propuesto aprobado | Mapa estelar (puntos y líneas) |
| Cuatro estrellas | Elegir un juego favorito en las 4 categorías | Vitral (bloques de color) |
| Reseña de la semana | Ganar una semana | Corona (dorado sobre oscuro) |
| Leyenda semanal | Ganar 3 semanas | Aurora (degradado frío) |
| Pionera o pionero | Tener la cuenta creada antes del 1 de enero de 2027 | Pergamino especial |

El fondo «Pergamino» (sencillo, el actual) lo tiene todo el mundo.

Preguntas abiertas:
1. ¿Te sirve este catálogo, o cambiás nombres, números o fondos? (El género: «Cartógrafa o cartógrafo» se puede llamar «Cartografía» para evitarlo.)
2. ¿Querés además insignias que otorgues a mano (por ejemplo «Fundador»)? Propongo dejarlas fuera por ahora y sumarlas después con una columna `manual`, sin interfaz.
3. ¿La insignia destacada se ve solo en el perfil (mi propuesta) o también al lado del nombre en reseñas y rankings? Lo segundo es más vistoso, pero agrega una consulta a cada lista de reseñas; se puede hacer después como mejora.

## Decisiones mías (para que las revises)
1. **Las insignias se guardan; la ganadora semanal se seguía calculando.** Una insignia es un logro: aunque después se borre la reseña, queda ganada. Por eso `user_badges` es una tabla y no se deriva en vivo. Es lo que dejamos anotado en el ADR 0011.
2. **Se otorgan con `award_badges()`**, una función SQL que mira los datos actuales de todas las personas y agrega las insignias que faltan (`on conflict do nothing`, así que repetirla no cambia nada). Es segura de llamar por cualquiera porque solo deriva de datos que ya existen. Se llama al abrir un perfil o `/semana`, en un componente dentro de `<Suspense>` y sin romper la página si falla. A esta escala es barata; si el sitio crece, se pasa a un cron.
3. **Retroactivas:** al aplicar la migración, quienes ya cumplen reciben su insignia.
4. **Nunca se quitan.** Si una reseña ganadora se borra, la semana pasa a la segunda más votada pero la insignia ya otorgada queda. Es una decisión consciente: más simple y menos injusto.
5. **Elegir insignia y fondo:** `profiles.featured_badge` y `profiles.background`. Un trigger rechaza una insignia que la persona no tiene o un fondo cuya insignia no ganó. Desde el cliente solo se puede actualizar esas dos columnas más las que ya se editan.
6. **Los fondos viven en el código** (un identificador por fondo y su estilo CSS); la base solo guarda el identificador y qué insignia lo desbloquea. Así cambiar un diseño no necesita migración.
7. **Los íconos** son SVG simples y originales, uno por insignia, con su nombre como texto accesible.
8. **Estante de insignias en el perfil:** muestra las ganadas y las que faltan (apagadas, con cómo conseguirlas). Es parte de lo que motiva a participar.
9. **Admin:** sin pantallas para insignias. Si hay que corregir algo, se hace por SQL.

## Casos que el spec no dice
- Persona que cumple varias reglas a la vez: recibe todas en la misma ejecución.
- Reseñas de juegos no publicados no cuentan; propuestas rechazadas o pendientes no cuentan para «Cartografía».
- Dos personas ganan la misma semana: no pasa, hay una ganadora global.
- Persona sin ninguna insignia: el estante lo dice y se muestra el fondo «Pergamino».
- Insignia destacada o fondo que ya no se puede usar: no pasa porque no se quitan; si el catálogo cambia, la base mantiene la integridad con claves foráneas.
- Dos pestañas eligiendo cosas distintas: gana la última; ambas son válidas.
- Una cuenta borrada se lleva sus insignias (cascada).
- «Pionera o pionero» depende de la fecha de creación de la cuenta; la fecha de corte queda en el catálogo.

---

### Tarea 38: Base de datos de insignias

**Archivos**
- Crear: `supabase/migrations/20261206120000_badges.sql`, `supabase/tests/database/rls_badges.test.sql`

**Interfaces**
- Produce: tabla `public.badges(slug text primary key, name, description, background text null, sort int)` con el catálogo inicial; `public.user_badges(user_id, badge_slug, earned_at, primary key (user_id, badge_slug))`; `profiles.featured_badge text null references badges(slug)` y `profiles.background text not null default 'pergamino'`; `public.award_badges() returns void` (security definer).

- [ ] Paso 1: tests pgTAP. Catálogo legible por todos y no editable; `user_badges` legible por todos y no escribible desde el cliente; `award_badges()` otorga cada insignia al cumplir su regla (1 y 5 reseñas, 1 propuesta aprobada, 4 favoritos, 1 y 3 semanas ganadas, cuenta anterior al corte), no otorga con reseñas de juegos no publicados ni con propuestas pendientes o rechazadas, es repetible, y no quita insignias aunque se borren los datos; la persona puede elegir una insignia destacada propia y un fondo desbloqueado, y no una insignia ajena ni un fondo bloqueado; borrar la cuenta borra sus insignias.
- [ ] Paso 2: `npx supabase test db`. Esperado: falla.
- [ ] Paso 3: migración (tablas, catálogo inicial, función, trigger de validación del equipamiento, RLS y permisos por columna).
- [ ] Paso 4: todo en verde, también las pruebas anteriores. Probar con `npx supabase db reset`.
- [ ] Paso 5: commit.

### Tarea 39: Lógica de insignias

**Archivos**
- Crear: `src/lib/badges/{types,backgrounds,schema,actions,queries}.ts` y sus tests.

**Interfaces**
- Produce: `listBadgeCatalog(): Promise<Badge[]>`, `listUserBadges(userId: string): Promise<EarnedBadge[]>`, `awardBadges(): Promise<void>` (llama a la función SQL; no lanza si falla), `saveCosmetics(input: { featured_badge: string | null; background: string }): Promise<SaveCosmeticsResult>`; `BACKGROUNDS: Record<BackgroundId, { label: string; className: string }>`.
- Consume: `getCurrentUser()`, cliente de Supabase del servidor.

- [ ] Paso 1: tests. Sin sesión no guarda; un fondo que no existe en `BACKGROUNDS` se rechaza antes de ir a la base; los errores del trigger se traducen a mensajes claros; `awardBadges` no rompe si falla; `listUserBadges` ordena por el orden del catálogo.
- [ ] Paso 2: `npm test`. Esperado: falla.
- [ ] Paso 3: implementar con el patrón de `src/lib/profiles`.
- [ ] Paso 4: tests, lint y typecheck en verde.
- [ ] Paso 5: commit.

### Tarea 40: Insignias y fondos en el perfil público

**Archivos**
- Crear: `src/components/badges/{badge-icon,badge-shelf,featured-badge}.tsx`, `src/components/badges/award-on-view.tsx`
- Modificar: `src/components/profiles/profile-header.tsx` (fondo e insignia destacada), `src/app/u/[username]/page.tsx`, `src/app/semana/page.tsx` (ejecutar `awardBadges()`), `src/app/globals.css` (clases de los fondos)

- [ ] Paso 1: tests de componentes. El estante muestra ganadas con fecha y las faltantes apagadas con cómo conseguirlas; el ícono tiene nombre accesible; el encabezado muestra la insignia destacada y aplica la clase del fondo elegido; un fondo desconocido cae en «Pergamino»; los textos de la persona siguen escapados; e2e: `/u/<usuario>` muestra el estante.
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: implementar; `awardBadges()` en un componente async dentro de `<Suspense>`.
- [ ] Paso 4: tests, e2e, lint, typecheck, build; revisar contraste de cada fondo en claro y oscuro y a 375 px.
- [ ] Paso 5: commit.

### Tarea 41: Elegir insignia y fondo en `/perfil`

**Archivos**
- Crear: `src/components/profiles/cosmetics-form.tsx`
- Modificar: `src/app/perfil/page.tsx`

- [ ] Paso 1: tests. Muestra solo las insignias ganadas como opciones y los fondos bloqueados deshabilitados con su requisito; guardar llama a `saveCosmetics`; sin insignias ganadas el formulario lo explica; e2e: `/perfil` sin sesión sigue pidiendo iniciar sesión.
- [ ] Paso 2: correr, esperado falla.
- [ ] Paso 3: implementar con vista previa del fondo.
- [ ] Paso 4: todo en verde, prueba manual con dos cuentas.
- [ ] Paso 5: commit.

### Tarea 42: Reglas, documentación y hoja de ruta

**Archivos**
- Modificar: `src/app/reglas/page.tsx` (apartado «Insignias»), `docs/ROADMAP.md`, `README.md`, pruebas de `/reglas`
- Crear: `docs/decisiones/0013-insignias-y-personalizacion.md`

- [ ] Paso 1: test e2e: `/reglas` tiene el apartado «Insignias». Paso 2: falla. Paso 3: texto (son cosméticas, no se compran, nunca se quitan salvo abuso, una por logro) y ADR (se guardan vs se calculan, función repetible vs cron, fondos en código). Paso 4: todo en verde. Paso 5: commit.

## Decisiones confirmadas (Ezequiel)
- Se suma **Beta tester** (manual, fondo «Plano»): la da él desde el SQL Editor; no la calcula `award_badges()`. Por ahora es la única manual.
- Las demás insignias del catálogo quedan como están (primera reseña, cronista, cartografía, cuatro estrellas, reseña de la semana, leyenda semanal, pionero).
- En el perfil las insignias se ven **destacadas al lado del nombre**, cada una con una descripción breve al pasar el cursor (también con foco de teclado y toque).

## Tareas (numeración actualizada)
- **39** Migración de Beta tester: columna `badges.manual`, fila `beta_tester`, y limpieza del perfil si se quita una insignia. + guía `docs/guias/insignias-manuales.md`.
- **40** `src/lib/badges`: `listBadgeCatalog`, `listUserBadges`, `awardBadges` (nunca lanza), `saveCosmetics`, `BACKGROUNDS` (pergamino, brasas, bosque, mapa_estelar, vitral, corona, aurora, pergamino_dorado, plano).
- **41** Perfil público: insignias junto al nombre con tooltip, estantería de ganadas y bloqueadas, fondo del perfil, íconos SVG originales; `awardBadges()` en un Suspense en perfiles y `/semana`.
- **42** `/perfil`: formulario para elegir insignia destacada y fondo.
- **43** `/reglas` + ADR 0013 + ROADMAP/README.
