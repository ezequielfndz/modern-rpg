# Modern RPG

[![CI](https://github.com/ezequielfndz/modern-rpg/actions/workflows/ci.yml/badge.svg)](https://github.com/ezequielfndz/modern-rpg/actions/workflows/ci.yml)

Sitio de nicho sobre juegos RPG: reseñas de Ezequiel, reseñas y puntuaciones de la comunidad, perfiles con juegos y personajes favoritos, juegos propuestos por la comunidad con moderación, discusiones y sugerencias.

En línea: <https://modern-rpg.vercel.app>

Es también una pieza de portafolio: frontend cuidado (tema oscuro y claro, estilo glass), base de datos con permisos reales (RLS) probados con pgTAP, autenticación con GitHub, Google y email, un CRUD completo y documentación del proceso.

> Estado: todas las fases hechas, incluida la trivia, el registro con email y el pulido final. Ver el [roadmap](docs/ROADMAP.md).

## Qué se puede hacer hoy

- Ver el catálogo de juegos con búsqueda y filtro por género, y la ficha de cada juego con la reseña de Ezequiel.
- Iniciar sesión con GitHub, con Google o con email y contraseña (registro con confirmación por mail y recuperación de la contraseña), escribir una reseña (con puntuación opcional del 1 al 10), editarla y borrarla.
- Tener un perfil público (`/u/<usuario>`) con nombre, descripción, reseñas, un juego favorito por categoría y hasta 3 personajes favoritos; se edita desde `/perfil`.
- Votar la reseña de la semana (`/semana`): un voto por semana, definitivo.
- Ganar insignias (Primera reseña, Cronista, Pionero, Voz de la comunidad y más), destacar una al lado del nombre y elegir el fondo del perfil desde `/perfil`.
- Participar en las discusiones (`/discusiones`): preguntar, compartir guías y consejos y debatir, con spoilers tapados hasta que alguien los pida, y dejar ideas para el sitio en las sugerencias (`/sugerencias`), que muestran su estado.
- Jugar a la trivia (`/trivia`): 10 preguntas de RPG con reloj, puntos por acierto, velocidad y racha, y ranking semanal e histórico.
- Proponer un juego con su portada (`/aportes`), ver si está en revisión, publicado o rechazado (con el motivo) y corregirlo.
- Reportar juegos, reseñas, discusiones y respuestas que no cumplan las [reglas](https://modern-rpg.vercel.app/reglas).
- Si sos admin: aprobar o rechazar propuestas (`/admin/propuestas`), resolver reportes y ocultar o cerrar hilos (`/admin/reportes`), cambiar el estado de las sugerencias, crear, editar y borrar juegos con portada desde el panel (`/admin/juegos`) y cargar las preguntas de la trivia (`/admin/trivia`).

## Lo más destacado (para quien revisa el código)

- **Permisos reales en la base.** Cada tabla tiene RLS, y cada regla está probada con pgTAP: quién puede leer, escribir o ver qué. Las funciones sensibles son `security definer` con permisos mínimos, y los avisos del Security Advisor que se aceptan a propósito están explicados en los ADR [0016](docs/decisiones/0016-endurecer-la-base.md) y [0017](docs/decisiones/0017-trivia.md).
- **Trivia a prueba de trampas, sin clave de servicio.** Las respuestas nunca llegan al navegador mientras se juega y el tiempo lo mide la base de datos, no el reloj del cliente. Toda la partida pasa por funciones de la base (ver [0017](docs/decisiones/0017-trivia.md)). Las 102 preguntas iniciales se verificaron una por una en fuentes web.
- **Pruebas primero.** Cada tarea empezó con pruebas que fallaban: Vitest para la lógica y los componentes, pgTAP para la base y Playwright para un recorrido de humo. En cada push, el CI corre lint, tipos, Vitest y build; pgTAP y Playwright se corren en local.
- **Accesibilidad y rendimiento medidos.** Lighthouse en local (build de producción): 99 a 100 en rendimiento y 100 en accesibilidad, mejores prácticas y SEO en `/juegos` y `/trivia`. Foco gestionado en la trivia, tema oscuro y claro con contraste de 4.5:1 probado, movimiento reducido respetado y esqueletos que evitan saltos de diseño.
- **SEO.** `robots.txt`, sitemap dinámico, metadatos y tarjeta para compartir, datos estructurados en las fichas de juego.
- **Decisiones documentadas.** Diecisiete ADR, un diseño y un plan por cada etapa grande, y guías de los pasos manuales.

## Stack

- Next.js (App Router, Cache Components) con TypeScript
- Tailwind CSS y shadcn/ui
- Supabase: Postgres con RLS, Auth (GitHub, Google y email) y Storage
- Vercel para el deploy
- Vitest, pgTAP y Playwright para las pruebas

## Cómo correrlo

Requisitos: Node 24 LTS o superior. Docker Desktop hace falta solo para correr la base de datos local y sus pruebas.

```bash
npm install
cp .env.example .env.local   # en PowerShell: Copy-Item .env.example .env.local
npm run dev
```

En `.env.local` van la URL del proyecto de Supabase y su clave pública ("publishable key"). Nunca pongas ahí la clave secreta.

Variables opcionales:

| Variable | Para qué sirve |
|---|---|
| `NEXT_PUBLIC_EMAIL_LOGIN=1` | muestra el ingreso y el registro con email (activarlo cuando el correo está configurado en Supabase) |
| `NEXT_PUBLIC_GOOGLE_LOGIN=1` | muestra «Continuar con Google» (activarlo cuando Google está configurado) |
| `NEXT_PUBLIC_SITE_URL` | dirección pública del sitio, para el sitemap y los enlaces absolutos |

Después de cambiar una variable `NEXT_PUBLIC_*`, reiniciá `npm run dev`.

Scripts disponibles:

| Script | Qué hace |
|---|---|
| `npm run dev` | servidor de desarrollo |
| `npm run build` | compilación de producción |
| `npm run lint` | revisión de estilo con ESLint |
| `npm run typecheck` | revisión de tipos con TypeScript |
| `npm test` | tests unitarios y de componentes con Vitest |
| `npm run e2e` | pruebas de humo con Playwright |
| `npx supabase test db` | pruebas de permisos (RLS) con pgTAP |

### Base de datos local

Con Docker Desktop en marcha:

```bash
npx supabase start       # levanta Postgres, Auth y Storage locales
npx supabase db reset    # aplica las migraciones y el seed (juegos de ejemplo)
npx supabase test db     # corre las pruebas pgTAP
```

Las migraciones están en `supabase/migrations/` y las pruebas en `supabase/tests/database/`. Las preguntas de la trivia vienen en una migración, no en el seed.

## Documentación

- [Roadmap](docs/ROADMAP.md): fases y estado.
- [Decisiones técnicas](docs/decisiones/): por qué se eligió cada cosa.
- [Diseño original](docs/superpowers/specs/2026-11-29-rpg-resenas-design.md): qué se construye y por qué.
- [Diseño de la comunidad](docs/superpowers/specs/2026-11-30-comunidad-design.md): hacia dónde crece el sitio.
- [Diseño de la trivia](docs/superpowers/specs/2026-12-10-trivia-design.md): reglas, puntos y cómo se protege.
- [Diseño del registro con email](docs/superpowers/specs/2026-12-09-registro-email-design.md): cómo se entra con email y contraseña.
- [Guías](docs/guias/): pasos manuales, como activar Google o el registro con email (correo propio, plantillas y variables).
- [Plan de las fases 0 a 3](docs/superpowers/plans/2026-11-29-rpg-resenas-fases-0-3.md), [plan de la fase 4](docs/superpowers/plans/2026-12-01-fase-4-perfiles.md), [plan de la fase 5](docs/superpowers/plans/2026-12-02-fase-5-aportes-comunidad.md), [plan de la fase 6](docs/superpowers/plans/2026-12-04-fase-6-resena-de-la-semana.md), [plan de la fase 7](docs/superpowers/plans/2026-12-05-fase-7-insignias.md) y [plan de la fase 8](docs/superpowers/plans/2026-12-05-fase-8-discusiones.md) y [plan del registro con email](docs/superpowers/plans/2026-12-09-registro-email.md).
