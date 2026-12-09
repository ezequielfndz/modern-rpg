# Registro e inicio de sesión con email: plan de implementación

> **Para quien ejecute:** usar superpowers:subagent-driven-development o superpowers:executing-plans. Los pasos usan casillas (`- [ ]`).

**Meta:** sumar registro, confirmación, ingreso y recuperación de contraseña con email, junto a GitHub y Google.

**Arquitectura:** formularios cliente con el cliente de Supabase del navegador (como `LoginButtons`), validados con zod. Los mails apuntan a `/auth/confirm`, una ruta nuestra que valida `token_hash` con `verifyOtp`, así funcionan abiertos en otro dispositivo. Sin migraciones: el trigger `handle_new_user` ya sirve.

**Stack:** Next.js 16.4.6, React 19, Tailwind 4, zod 4, Supabase Auth, Vitest, Playwright, pgTAP.

**Spec:** `docs/superpowers/specs/2026-12-09-registro-email-design.md`

## Restricciones globales
- Textos en español con voseo; contraste 4.5:1 (texto) y 3:1 (controles); funciona en claro, oscuro y 375 px.
- Contraseña de 8 a 72 caracteres; nombre opcional de 2 a 40; email válido; términos obligatorios.
- El email nunca es público ni origina el nombre de usuario.
- Rutas nuevas (`/registro`, `/recuperar`, `/restablecer`) con `robots: { index: false }` y datos de runtime dentro de `<Suspense>`.
- `next` siempre pasa por `safeNextPath` (`@/lib/auth/next-path`). Tipos del `/auth/confirm`: solo `email` y `recovery`.
- Formulario de email visible solo con `NEXT_PUBLIC_EMAIL_LOGIN === "1"`.
- Tests primero (`paso-A-tests` falla antes del código); tsconfig sin flag `s` en regex.
- Commits `tipo: mensaje`, sin paréntesis ni scope.

## Foco de revisión
- Registrar un email ya existente: misma pantalla «Revisá tu correo», sin revelar que existe (Tarea 55, `register-form.test.tsx`).
- `/auth/confirm` con `next` externo (`//evil.com`, `https://evil.com`): redirige a `/` (Tarea 54).
- `/auth/confirm` con `type` inválido o token vencido: `/login?error=enlace`, sin 500 (Tarea 54).
- Contraseña de 73 caracteres, solo espacios o email con mayúsculas y espacios alrededor: se rechaza o se normaliza (Tarea 54).
- Usuario sin confirmar que intenta entrar: mensaje con botón «Reenviar» que respeta los 60 s (Tarea 55).
- Alta por email sin nombre: usuario «jugador…», nunca derivado del email (Tarea 53).

## Mapa de archivos
- `supabase/config.toml` (editar), `supabase/templates/confirmacion.html`, `supabase/templates/recuperacion.html`
- `supabase/tests/database/signup_email.test.sql`
- `docs/guias/registro-con-email.md`
- `src/lib/auth/schemas.ts`, `src/lib/auth/errors.ts`, `src/lib/auth/email-login.ts`
- `src/app/auth/confirm/route.ts`
- `src/components/auth/{email-login-form,register-form,recover-form,reset-form,resend-button}.tsx`
- `src/app/{registro,recuperar,restablecer}/page.tsx`; `src/app/login/page.tsx` (editar)
- `e2e/smoke.spec.ts` (editar), páginas legales, `docs/decisiones/0015-registro-con-email.md`, ROADMAP, README

---

### Tarea 53: configuración local, base de datos y guía

**Files:** crear las dos plantillas, `signup_email.test.sql` y la guía; editar `config.toml`.

**Interfaces:**
- Produce: plantillas con enlace `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email|recovery`. Por eso todo `emailRedirectTo` (Tarea 55) lleva siempre un query (`?next=...`).

- [ ] **Paso 1: test pgTAP `signup_email.test.sql`.** Inserta en `auth.users` con `raw_user_meta_data` `{"full_name":"Ana Gómez"}` y verifica `profiles.display_name = 'Ana Gómez'` y username que empieza con `ana`. Segundo caso: sin nombre y email `persona.secreta@example.com`: el username empieza con `jugador` y **no contiene** `persona`. Tercer caso: nombre de 1 carácter: cae a `jugador`. Usar `select is(...)`, no `select` sueltos.
- [ ] **Paso 2: correr `npx supabase test db`.** Debe pasar ya (el trigger no cambia); si falla, el test está mal o el trigger tiene un hueco, y se corrige antes de seguir.
- [ ] **Paso 3: `config.toml`.** En `[auth.email]`: `enable_signup = true`, `enable_confirmations = true`, `minimum_password_length = 8`. Plantillas `[auth.email.template.confirmation]` y `[auth.email.template.recovery]` con `subject` en español y `content_path = "./supabase/templates/..."`. `additional_redirect_urls` con `http://localhost:3000/**`.
- [ ] **Paso 4: plantillas HTML** en español, con botón y el enlace en texto plano por si el botón no anda, estilo sobrio con contraste suficiente.
- [ ] **Paso 5: guía `docs/guias/registro-con-email.md`.** Pasos numerados: cuenta en el proveedor de SMTP (confirmar Brevo y el remitente sin dominio al escribirla), cargar el SMTP en Supabase, «Confirm email», mínimo 8, pegar las dos plantillas, URL permitida `https://modern-rpg.vercel.app/**`, variable de Vercel y redeploy, cómo probar con un mail real y qué mirar si cae en spam. Incluir el tope de 30 mails por hora.
- [ ] **Paso 6: verificar** `npx supabase db reset` y `npx supabase test db` en verde; abrir Inbucket (`http://localhost:54324`) con `npx supabase status`.
- [ ] **Paso 7: commit** `chore: configuracion de email, pruebas de alta y guia de smtp`

### Tarea 54: esquemas, errores y ruta de confirmación

**Files:** crear `schemas.ts`, `errors.ts`, `email-login.ts`, `auth/confirm/route.ts` y sus tests (`*.test.ts` al lado).

**Interfaces:**
- Produce `schemas.ts`: `registerSchema` (`name?`, `email`, `password`, `acceptTerms: true`), `loginSchema` (`email`, `password`), `recoverSchema` (`email`), `resetSchema` (`password`, `confirm`, con error en `confirm` si no coinciden). Email se recorta y pasa a minúsculas. Contraseña no se recorta.
- Produce `errors.ts`: `authErrorMessage(error: { code?: string; message?: string } | null | undefined, context: "login" | "register" | "recover" | "reset"): string` y `isUnconfirmed(error): boolean`.
- Produce `email-login.ts`: `isEmailLoginEnabled(): boolean`.
- Produce `GET /auth/confirm?token_hash&type&next`.

- [ ] **Paso 1: tests de esquemas.** Casos: email con mayúsculas y espacios se normaliza; contraseña de 7 falla, de 8 pasa, de 72 pasa, de 73 falla; nombre de 1 carácter falla, vacío pasa; términos `false` falla; `confirm` distinto falla con path `["confirm"]`.
- [ ] **Paso 2: tests de errores.** Mapear códigos de Supabase: `invalid_credentials` → «Email o contraseña incorrectos.»; `email_not_confirmed` → «Todavía no confirmaste tu email.» (`isUnconfirmed` verdadero); `over_email_send_rate_limit` y `over_request_rate_limit` → «Hiciste muchos intentos. Esperá un rato y probá de nuevo.»; `weak_password` → «La contraseña es muy débil.»; `same_password` en `reset` → «Elegí una contraseña distinta a la anterior.»; desconocido o `null` → «No pudimos completar la acción. Probá de nuevo.». Ningún texto contiene el mensaje crudo de Supabase.
- [ ] **Paso 3: tests de la ruta** (mock de `@/lib/supabase/server` y `next/navigation`): `type=email` válido → `verifyOtp({ type: "email", token_hash })` y redirección a `next`; `type=recovery` → redirección a `/restablecer`; `next=//evil.com` y `next=https://evil.com` → `/`; `type=magiclink`, `token_hash` ausente o `verifyOtp` con error → `/login?error=enlace`.
- [ ] **Paso 4: correr los tres y ver que fallan** (módulos inexistentes).
- [ ] **Paso 5: implementar** las firmas de arriba. En la ruta: usar el cliente de servidor ya existente en `auth/callback/route.ts`, `safeNextPath` para `next`.
- [ ] **Paso 6: `/login` entiende `?error=enlace`:** texto «Ese enlace venció o ya se usó. Pedí uno nuevo.» (test en el de `login/page`).
- [ ] **Paso 7: lint, typecheck y test en verde.**
- [ ] **Paso 8: commit** `feat: esquemas de email, errores en español y ruta de confirmacion`

### Tarea 55: pantallas y e2e

**Files:** crear los cinco componentes y las tres páginas con sus tests; editar `login/page.tsx` y `e2e/smoke.spec.ts`.

**Interfaces:**
- Consumes: esquemas, `authErrorMessage`, `isUnconfirmed`, `isEmailLoginEnabled`, `safeNextPath`, cliente Supabase del navegador.
- Produce: `EmailLoginForm({ next })`, `RegisterForm({ next })`, `RecoverForm()`, `ResetForm()`, `ResendButton({ email, kind: "signup" | "recovery" })`.

- [ ] **Paso 1: tests de componentes** (`renderToStaticMarkup`, mocks de `next/link`, `next/navigation` y del cliente Supabase):
  - `EmailLoginForm`: campos con `label` (Email, Contraseña), enlaces a `/recuperar` y `/registro`, botón «Entrar».
  - `RegisterForm`: nombre (opcional), email, contraseña, casilla de términos con enlace a `/terminos`, botón «Crear cuenta»; `signUp` llamado con `options.data.full_name`, `terms_accepted_at` y `emailRedirectTo` = `${origin}/auth/confirm?next=<next codificado>`; **cualquier** respuesta sin error, incluido un usuario existente (identities vacías), muestra «Revisá tu correo» con aviso de mirar spam.
  - `ResendButton`: arranca deshabilitado 60 s; llama a `resend` (signup) o `resetPasswordForEmail` (recovery).
  - `RecoverForm`: siempre muestra el mismo mensaje de éxito, exista o no el email.
  - `ResetForm`: llama a `updateUser({ password })` y redirige a `/`; sin sesión de recuperación muestra «El enlace venció» con enlace a `/recuperar`.
  - Páginas: `noindex`; `/login` muestra el formulario solo con `NEXT_PUBLIC_EMAIL_LOGIN=1` y, con el interruptor apagado, el resto queda igual.
  - Errores con `role="alert"` y `aria-live`; nada depende solo del color.
- [ ] **Paso 2: e2e** (sin enviar mails reales; sin interruptor, el formulario no aparece): `/login` mantiene h1 y botones; con la variable en el `webServer` del e2e, `/registro` valida en el cliente: contraseña corta muestra el error, términos sin marcar bloquea. `/recuperar` y `/restablecer` cargan con h1.
- [ ] **Paso 3: correr y ver que fallan.**
- [ ] **Paso 4: implementar** componentes y páginas con los componentes de siempre (`glass`, tokens existentes). Espera de 60 s con contador; botones deshabilitados mientras se envía; foco al primer error. Dejar un `<div data-captcha-slot />` comentado como lugar para el captcha, sin construirlo.
- [ ] **Paso 5: lint, typecheck, test, build y e2e en verde.** Prueba manual en `npm run dev` con Inbucket: registro, confirmación en otro navegador, ingreso, recuperación, reenvío, claro, oscuro y 375 px.
- [ ] **Paso 6: commit** `feat: registro, ingreso y recuperacion con email`

### Tarea 56: legal, ADR y cierre

**Files:** editar `/privacidad`, `/terminos`, `/reglas` (si corresponde), tests asociados, ROADMAP, README; crear `docs/decisiones/0015-registro-con-email.md`.

- [ ] **Paso 1: tests** que fallan: `/privacidad` menciona email y contraseña cifrada y al servicio de envío de mails; `/terminos` pide un email real y confirmarlo.
- [ ] **Paso 2: implementar los textos** (voseo, sin prometer lo que no hacemos).
- [ ] **Paso 3: ADR 0015** con el contexto (sin dominio, SMTP, 30 mails por hora), las 4 alternativas del diseño, la decisión, las consecuencias (captcha pendiente) y el interruptor.
- [ ] **Paso 4: ROADMAP y README:** registro por email hecho; captcha, cambiar email o contraseña desde `/perfil` y borrar cuenta como pendientes.
- [ ] **Paso 5: verificación completa** (lint, typecheck, test, build, e2e, `db reset`, `test db`).
- [ ] **Paso 6: commit** `docs: adr de registro con email y cierre`

---

## Autorrevisión
- **Cobertura:** rutas, `/login`, mensajes, confirmación en otro dispositivo, vinculación de identidades (Supabase, sin código), plantillas, SMTP y guía, interruptor, legal, captcha (solo el lugar previsto), ADR: todo tiene tarea.
- **Tipos:** `authErrorMessage`, `isUnconfirmed`, `isEmailLoginEnabled` y los componentes se definen en las tareas 54 y 55 y se usan con los mismos nombres.
- **Proporción:** código solo donde el diseño lo fija (textos, firmas, casos).
