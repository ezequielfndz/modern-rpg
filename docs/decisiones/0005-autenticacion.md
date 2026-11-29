# 0005. Autenticación: sesión con @supabase/ssr y proxy.ts

Fecha: 2026-11-29
Estado: aceptada

## Contexto

El sitio es público, pero reseñar y puntuar requiere cuenta, y el panel de administración solo lo usa Ezequiel. Next.js 16 con `cacheComponents` activo impone dos reglas: el archivo `middleware.ts` ahora se llama `proxy.ts`, y todo lo que lee cookies o sesión debe ir dentro de un `<Suspense>`. Fuentes: documentación oficial de Next.js (proxy y autenticación con Cache Components) y de Supabase (Auth del lado del servidor con Next.js).

## Decisión

- **Paquetes:** `@supabase/supabase-js` y `@supabase/ssr`. Variables de entorno: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (la clave pública, nunca la secreta).
- **`src/proxy.ts`** refresca la sesión en cada petición con `getClaims()`. No protege rutas: el sitio es público.
- **Protección real en el servidor:** `requireAdmin()` en cada página y acción de administración. El proxy no cubre las acciones de servidor, por eso cada una verifica por su cuenta. Además, la base aplica RLS como última barrera.
- **Rol:** sale de `profiles.role` en la base, nunca del navegador.
- **Cabecera:** el botón de sesión va dentro de `<Suspense>` con un espacio reservado, para que el resto de la página siga siendo estático.
- **Acceso:** GitHub primero; Google se suma cuando esté configurado.
- **Desarrollo:** la app local se conecta al proyecto de Supabase en la nube, para no configurar OAuth dos veces. La base local con Docker se usa para migraciones y pruebas de permisos.
- **Redirección tras el login:** el parámetro `next` se valida (`safeNextPath`) para impedir redirecciones a sitios externos.

## Alternativas descartadas

- **Proteger rutas desde el proxy:** no alcanza, porque no cubre las acciones de servidor.
- **Guardar el rol en el token o en el navegador:** se podría manipular o quedar desactualizado.
- **Usar `getSession()` para decidir permisos en el servidor:** Supabase lo desaconseja; se usa `getClaims()`.

## Consecuencias

- Hay que cargar las dos variables de entorno también en Vercel.
- Los datos de desarrollo y de producción comparten el mismo proyecto de Supabase mientras no haya uno separado.
