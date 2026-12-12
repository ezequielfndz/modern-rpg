# Modern RPG

Sitio de nicho sobre juegos RPG: reseñas de Ezequiel, reseñas y puntuaciones de la comunidad, perfiles con juegos y personajes favoritos, juegos propuestos por la comunidad con moderación, discusiones y sugerencias.

En línea: <https://modern-rpg.vercel.app>

Es también una pieza de portafolio: frontend cuidado (tema oscuro y claro, estilo glass), base de datos con permisos reales (RLS) probados con pgTAP, autenticación con GitHub, Google y email, un CRUD completo y documentación del proceso.

> Estado: fases 0 a 9 hechas (incluida la trivia) y el registro con email. Sigue el pulido final. Ver el [roadmap](docs/ROADMAP.md).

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

## Documentación

- [Roadmap](docs/ROADMAP.md): fases y estado.
- [Decisiones técnicas](docs/decisiones/): por qué se eligió cada cosa.
- [Diseño original](docs/superpowers/specs/2026-11-29-rpg-resenas-design.md): qué se construye y por qué.
- [Diseño de la comunidad](docs/superpowers/specs/2026-11-30-comunidad-design.md): hacia dónde crece el sitio.
- [Diseño del registro con email](docs/superpowers/specs/2026-12-09-registro-email-design.md): cómo se entra con email y contraseña.
- [Guías](docs/guias/): pasos manuales, como activar Google o el registro con email (correo propio, plantillas y variables).
- [Plan de las fases 0 a 3](docs/superpowers/plans/2026-11-29-rpg-resenas-fases-0-3.md), [plan de la fase 4](docs/superpowers/plans/2026-12-01-fase-4-perfiles.md), [plan de la fase 5](docs/superpowers/plans/2026-12-02-fase-5-aportes-comunidad.md), [plan de la fase 6](docs/superpowers/plans/2026-12-04-fase-6-resena-de-la-semana.md), [plan de la fase 7](docs/superpowers/plans/2026-12-05-fase-7-insignias.md) y [plan de la fase 8](docs/superpowers/plans/2026-12-05-fase-8-discusiones.md) y [plan del registro con email](docs/superpowers/plans/2026-12-09-registro-email.md).
