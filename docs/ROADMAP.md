# Roadmap

Cada fase termina con algo publicado y funcionando. Fuente: [diseño](superpowers/specs/2026-11-29-rpg-resenas-design.md), sección 8.

## Fase 0: base y documentación (hecha)
- [x] Diseño aprobado
- [x] Plan de construcción de las fases 0 a 3
- [x] Repositorio en GitHub
- [x] Proyecto en Supabase
- [x] Proyecto en Vercel
- [x] README, roadmap y notas de decisión

## Fase 1: esqueleto y estilo (hecha)
- [x] Next.js, Tailwind, Vitest y CI
- [x] Identidad visual elegida (Grimorio, nombre Modern RPG)
- [x] Layout y portada con tema oscuro y claro
- [x] Primer deploy en Vercel

## Fase 2: juegos y panel de administración (hecha)
- [x] Esquema, RLS y storage de portadas
- [x] Login con GitHub (Google queda para después)
- [x] Lógica pura: slugs, validación de juegos, promedio de puntajes
- [x] CRUD de juegos para el admin
- [x] Páginas públicas de juegos (listado con filtros, detalle, sitemap)

## Fase 3: cuentas y reseñas de usuarios (hecha)
- [x] Esquema y RLS de reseñas
- [x] Reseñas y puntuaciones en la interfaz
- [x] Datos de ejemplo, pruebas de humo, "Editar reseña" y puntuación como número

Desde el 2026-11-30 el proyecto crece hacia una comunidad. Ver [el diseño](superpowers/specs/2026-11-30-comunidad-design.md).

## Estilo visual (hecho)
- [x] Estilo glass (vidrio) en tarjetas, reseñas y formularios
- [x] Tipografías: Metamorphous para el logo y los títulos, Alegreya Sans para el texto ([0007](decisiones/0007-tipografia-metamorphous.md), [0008](decisiones/0008-tipografia-texto-y-fondo-propio.md))
- [x] Fondo decorativo propio (círculo arcano en SVG)

## Fase 4: perfiles (hecha)
- [x] Base de datos: usuario público, descripción, personajes y juegos favoritos, con RLS y pgTAP
- [x] Validación, consultas y acciones de perfil
- [x] Perfil público en `/u/<usuario>` con enlace desde cada reseña
- [x] Edición en `/perfil` y acceso desde la cabecera
- Detalles en [0009](decisiones/0009-perfiles.md).

## Fase 5: aportes de la comunidad (hecha)
- [x] Base de datos: juegos pendientes, publicados o rechazados, con RLS y pgTAP
- [x] Proponer juegos con portada y corregir los rechazados (`/aportes`)
- [x] Juegos sin reseña del editor en la parte pública, con «Propuesto por»
- [x] Panel de moderación: aprobar, rechazar con motivo y editar (`/admin/propuestas`)
- [x] Reportes de juegos y reseñas, y panel `/admin/reportes`
- [x] Reglas de la comunidad (`/reglas`)
- Detalles en [0010](decisiones/0010-aportes-y-moderacion.md).

## Fase 5 bis: diseño (hecha)
- [x] Contraste medido en claro y oscuro: todo el texto pasa 4.5:1; el borde de los campos sube para pasar 3:1
- [x] Banda «¿Falta tu juego favorito?» en la portada
- [x] Cabecera en dos filas en pantallas chicas, con prueba de que ninguna página se desborda a 375 px

## Fase 6: reseña de la semana (hecha)
- [x] Base de datos: votos (uno por persona y semana, definitivo) y vista de ganadoras, con pgTAP
- [x] Votar con confirmación en `/semana` y en la ficha del juego
- [x] Reseña destacada en la portada, historial de ganadoras y marca en la ficha
- [x] Reglas de la votación en `/reglas`
- Detalles en [0011](decisiones/0011-resena-de-la-semana.md).

## Fase 6 bis: formas de entrar (hecha)
- [x] Acceso con Google (código listo; se activa con la guía [login-con-google](guias/login-con-google.md))
- [x] Registro con email y contraseña: confirmación por mail, ingreso y recuperación de la contraseña (código listo; se activa con la guía [registro-con-email](guias/registro-con-email.md))
- [ ] Captcha en los formularios (Turnstile o hCaptcha), cuando haga falta
- [ ] Cambiar el email o la contraseña y borrar la cuenta desde `/perfil`
- Detalles en [0012](decisiones/0012-acceso-con-google.md) y [0015](decisiones/0015-registro-con-email.md).

## Fase 7: insignias y personalización (hecha)
- [x] Base de datos: catálogo, insignias ganadas y elecciones del perfil, con reglas en triggers y pgTAP (`award_badges()` repetible)
- [x] Ocho insignias: Primera reseña, Cronista, Cartografía, Cuatro estrellas, Reseña de la semana, Leyenda semanal, Pionero y Beta tester (manual, ver [guía](guias/insignias-manuales.md))
- [x] Perfil público: insignia destacada al lado del nombre con descripción al pasar el cursor, y estantería de ganadas y bloqueadas
- [x] Nueve fondos para la cabecera, con prueba de contraste (4.5:1) en claro y oscuro
- [x] Elegir insignia destacada y fondo desde `/perfil`
- Detalles en [0013](decisiones/0013-insignias-y-fondos.md).

## Fase 8: discusiones y sugerencias (hecha)
- [x] Base de datos: hilos, respuestas, topes por día, ocultar y cerrar, y reportes de hilos y respuestas, con pgTAP
- [x] Discusiones (`/discusiones`) con categorías y filtros, spoilers tapados y sección en la ficha de cada juego
- [x] Escribir, responder, borrar y reportar, con límites claros
- [x] Sugerencias (`/sugerencias`) con estado (Pendiente, En estudio, Hecha, Descartada) que cambia la administración
- [x] Moderación desde `/admin/reportes` y desde la página del hilo: ocultar, mostrar, cerrar y reabrir
- [x] Invitaciones: «Comunidad» en la cabecera, banda en la portada, enlaces en el pie y el sitemap, y reglas, privacidad y términos al día
- [x] Insignia «Voz de la comunidad» (una discusión y cinco respuestas en las de otras personas) y fondo «Taberna»
- Detalles en [0014](decisiones/0014-discusiones-y-sugerencias.md).

## Fase 9: trivia (hecha)
- [x] Reglas y diseño: 10 preguntas, 10 s cada una, puntos por acierto, bono de velocidad y racha, 3 partidas por día
- [x] Base de datos: preguntas (solo admin), partidas con copia de las preguntas, resultados y rankings, con pgTAP
- [x] Lógica del servidor: empezar, preguntar y responder, con el tiempo medido en la base
- [x] Pantallas de juego y de resultado, con teclado (1 a 4) y reloj
- [x] `/trivia` con modos (Mezcla o un juego) y rankings semanal e histórico
- [x] Panel de admin para las preguntas (`/admin/trivia`): alta, edición, filtro y borrado
- [x] 102 preguntas iniciales verificadas en la web
- Detalles en [0017](decisiones/0017-trivia.md).

## Fase 10: pulido final
SEO, accesibilidad, rendimiento, README final y entrada en el portafolio.
