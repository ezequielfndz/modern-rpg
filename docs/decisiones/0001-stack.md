# 0001. Stack: Next.js + Supabase + Tailwind/shadcn en Vercel

Fecha: 2026-11-29
Estado: aceptada

## Contexto

El proyecto parte de un generador de sitio estático (BlogDeCafé). El nuevo sitio necesita usuarios, base de datos, permisos y un CRUD, y las librerías de UI elegidas (Animate UI, Forge UI y otras) son de React con Tailwind y shadcn.

## Decisión

Next.js (App Router) con TypeScript, Supabase para Postgres, Auth y Storage, Tailwind y shadcn/ui para la interfaz, y Vercel para publicar.

## Alternativas descartadas

- **Mantener el generador estático con funciones serverless:** reutiliza código, pero el login y los formularios quedan hechos a mano y las librerías React casi no se usan.
- **Nuxt (Vue) con Supabase:** es el stack que mejor domina el autor, pero casi todas las librerías elegidas son React.

## Consecuencias

- Los permisos se aplican en la base con RLS, no solo en la interfaz.
- Se reescribe la parte visual del proyecto anterior; del sitio de café solo se reutilizan ideas (filtros, modo oscuro, SEO).
- Todo corre en planes gratuitos de Vercel y Supabase.
