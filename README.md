# modern-rpg

Sitio de nicho sobre juegos RPG: reseñas de Ezequiel, reseñas y puntuaciones de la comunidad, y más adelante guías, trivias y perfiles con juegos favoritos.

Es también una pieza de portafolio: muestra un frontend cuidado, base de datos con permisos reales (RLS), autenticación, un CRUD completo y documentación del proceso.

> Estado: fase 1 en curso. Ver el [roadmap](docs/ROADMAP.md).

## Stack

- Next.js (App Router) con TypeScript
- Tailwind CSS y shadcn/ui
- Supabase: Postgres, Auth (GitHub y Google) y Storage
- Vercel para el deploy
- Vitest, pgTAP y Playwright para las pruebas

## Cómo correrlo

Requisitos: Node 24 LTS o superior (Vite 8 pide al menos 20.19 o 22.12). Docker Desktop hará falta desde la fase 2 (base de datos local).

```bash
npm install
cp .env.example .env.local   # en PowerShell: Copy-Item .env.example .env.local
npm run dev
```

Scripts disponibles:

| Script | Qué hace |
|---|---|
| `npm run dev` | servidor de desarrollo |
| `npm run build` | compilación de producción |
| `npm run lint` | revisión de estilo con ESLint |
| `npm run typecheck` | revisión de tipos con TypeScript |
| `npm test` | tests con Vitest |

## Documentación

- [Roadmap](docs/ROADMAP.md): fases y estado.
- [Decisiones técnicas](docs/decisiones/): por qué se eligió cada cosa.
- [Diseño](docs/superpowers/specs/2026-11-29-rpg-resenas-design.md): qué se construye y por qué.
- [Plan de construcción](docs/superpowers/plans/2026-11-29-rpg-resenas-fases-0-3.md): tareas de las fases 0 a 3.
