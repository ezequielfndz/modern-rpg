# Modern RPG

Sitio de nicho sobre juegos RPG: reseñas de Ezequiel, reseñas y puntuaciones de la comunidad, y perfiles con juegos y personajes favoritos. Más adelante: aportes de la comunidad, reseña de la semana, insignias y discusiones.

En línea: <https://modern-rpg.vercel.app>

Es también una pieza de portafolio: frontend cuidado (tema oscuro y claro, estilo glass), base de datos con permisos reales (RLS) probados con pgTAP, autenticación con GitHub, un CRUD completo y documentación del proceso.

> Estado: fases 0 a 4 hechas. Sigue la fase 5 (aportes de la comunidad). Ver el [roadmap](docs/ROADMAP.md).

## Qué se puede hacer hoy

- Ver el catálogo de juegos con búsqueda y filtro por género, y la ficha de cada juego con la reseña de Ezequiel.
- Iniciar sesión con GitHub, escribir una reseña (con puntuación opcional del 1 al 10), editarla y borrarla.
- Tener un perfil público (`/u/<usuario>`) con nombre, descripción, reseñas, un juego favorito por categoría y hasta 3 personajes favoritos; se edita desde `/perfil`.
- Si sos admin: crear, editar y borrar juegos con portada desde el panel (`/admin/juegos`).

## Stack

- Next.js (App Router, Cache Components) con TypeScript
- Tailwind CSS y shadcn/ui
- Supabase: Postgres con RLS, Auth (GitHub) y Storage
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
- [Plan de las fases 0 a 3](docs/superpowers/plans/2026-11-29-rpg-resenas-fases-0-3.md) y [plan de la fase 4](docs/superpowers/plans/2026-12-01-fase-4-perfiles.md).
