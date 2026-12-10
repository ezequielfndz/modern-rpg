# 0012: Acceso con Google

Fecha: 2026-12-05. Estado: aceptada.

## Contexto
Hasta ahora solo se entraba con GitHub, que mucha gente que juega RPG no tiene. Se quiere abrir el sitio a más personas.

## Decisiones
- **Google primero, con el mismo flujo OAuth** que GitHub (`signInWithOAuth` y la ruta `/auth/callback`). No se toca la sesión ni los permisos.
- **El botón se enciende con `NEXT_PUBLIC_GOOGLE_LOGIN=1`.** Evita que aparezca un botón roto si se despliega antes de configurar Supabase. Es una bandera de compilación: cambiarla pide un deploy nuevo.
- **El usuario sale del nombre de la cuenta** cuando el proveedor no trae `user_name` (Google no lo trae): minúsculas, sin tildes, con guion bajo y con sufijo si choca o está reservado. El nombre ya era público (se muestra en el perfil); la persona puede cambiar el usuario en `/perfil`. No se usa el email para no filtrarlo en una dirección pública.
- **El avatar se acepta solo si es `https` y viene de GitHub o Google**, los orígenes que `next/image` tiene permitidos. Cualquier otro valor queda en `null`. Así un dato raro del proveedor no puede romper la página de un perfil, y queda cubierto el día que se sume otro proveedor.
- **Cuentas con el mismo email** (GitHub y Google): Supabase las vincula cuando el email está verificado en ambos proveedores. No se agrega lógica propia.

## Qué se descartó
- **Registro con email y contraseña por ahora** (se retomó después, ver [0015](0015-registro-con-email.md)): pide correo propio (el de Supabase tiene un límite muy bajo), recuperación de contraseña, captcha y rever la votación semanal, porque crear cuentas falsas sería mucho más fácil. Queda como siguiente paso, tal vez con enlace por email, sin contraseña.
- **Sacar el usuario del email:** puede revelar datos personales en una dirección pública.

## Cómo se verifica
- `signup_profiles.test.sql` (13 pruebas, `npx supabase test db`): usuario y nombre desde Google, avatar con `picture`, prioridad del usuario de GitHub, nombres repetidos, reservados, sin datos, largos, y avatares de orígenes no permitidos.
- Vitest: el botón de Google aparece solo con la bandera y antes que GitHub; `next.config` permite los avatares de Google.
- Prueba manual con una cuenta de Google real (ver `docs/guias/login-con-google.md`).
