# 0015: Registro e ingreso con email

Fecha: 2026-12-09. Estado: aceptada.

## Contexto
Hasta ahora se entraba solo con GitHub o Google. Mucha gente que juega no usa ninguno de los dos, o no quiere atar su cuenta a ellos. Se suma el acceso con **email y contraseña**, con confirmación del email y recuperación de la contraseña. Diseño: [2026-12-09-registro-email-design.md](../superpowers/specs/2026-12-09-registro-email-design.md); plan: [2026-12-09-registro-email.md](../superpowers/plans/2026-12-09-registro-email.md).

Restricciones que pesaron: el correo por defecto de Supabase solo envía a miembros de la organización y 2 mails por hora; no hay dominio propio (el sitio vive en `modern-rpg.vercel.app`); el email nunca debe volverse público.

## Decisiones
- **Email y contraseña con confirmación obligatoria.** Quien no confirmó no puede entrar. Es lo que la mayoría espera y suma «Olvidé mi contraseña».
- **Los enlaces de los mails apuntan a una ruta nuestra, `/auth/confirm`**, que valida `token_hash` con `verifyOtp`. A diferencia del flujo por defecto (PKCE), funciona abierto en otro dispositivo o navegador: alguien se registra en la computadora y confirma desde el celular. Acepta solo los tipos `email` y `recovery`; el `next` pasa por `safeNextPath`; cualquier falla (token vencido, tipo raro o caída de Supabase) lleva a `/login?error=enlace` en vez de un error 500.
- **Las plantillas de mail viven en el repo** (`supabase/templates/`), se usan en local y se pegan tal cual en el panel de Supabase. Usan `{{ .RedirectTo }}`, por eso todo registro o recuperación manda un `?next=` en la dirección de retorno.
- **No hay migración.** El trigger `handle_new_user` ya toma el nombre de `full_name`; sin nombre el usuario queda «jugador» más un sufijo. **El nombre de usuario público nunca sale del email** (pgTAP `signup_email.test.sql` lo fija).
- **Un email que ya tiene cuenta se ve igual que uno nuevo** («Revisá tu correo», con enlaces para ingresar o recuperar la contraseña), y la recuperación dice «Si hay una cuenta con…». Así nadie puede averiguar quién está registrado.
- **Los errores de Supabase se traducen y nunca se muestran tal cual** (pueden salir en inglés o revelar datos): un solo texto para email o contraseña incorrectos, aviso de email sin confirmar con botón para reenviar, límite de intentos, contraseña débil y enlace vencido. Al ingresar no se exige el mínimo de 8 caracteres (solo que haya algo escrito), para no dejar afuera cuentas con otra regla.
- **Contraseña de 8 a 72 caracteres** (72 es el límite de bcrypt), sin solo espacios y sin recortar. El mínimo también se fija en Supabase.
- **Reenviar espera 60 segundos** entre mails, para no gastar el tope por hora.
- **Mismo email que otra cuenta:** Supabase vincula identidades con el mismo email verificado. No se agrega lógica propia.
- **Se enciende con `NEXT_PUBLIC_EMAIL_LOGIN=1`**, igual que Google. Apagado, `/registro`, `/recuperar` y `/restablecer` dan 404 y `/login` queda como antes: el formulario nunca aparece antes de que el correo funcione. Es una variable de compilación; cambiarla pide un deploy nuevo.
- **Correo propio por SMTP.** Con SMTP propio Supabase aplica un tope de 30 mails por hora (se puede subir). La guía [registro-con-email](../guias/registro-con-email.md) arma el correo con Brevo: plan gratuito y remitente sin dominio propio.
- **Brevo bloquea por defecto las IP que no conoce**, y las de Supabase cambian, así que hay que desactivar el bloqueo para claves SMTP (la clave sigue protegiendo la cuenta). Se descubrió en la primera prueba real: error `525 5.7.1 Unauthorized IP address`. Cuando el envío falla, la pantalla dice «No pudimos enviar el mail ahora. Probá de nuevo en un rato.».
- **Captcha: dejado para después.** Las pantallas tienen un lugar marcado para sumarlo (Turnstile o hCaptcha, que Supabase soporta en registro, ingreso y recuperación). Mientras tanto frenan los abusos la confirmación del email y el tope de mails por hora.

## Qué se descartó
- **Enlace mágico o código por mail, sin contraseña:** una sola pantalla, pero cada ingreso gasta un mail y con 30 por hora se satura.
- **Enlaces por defecto de Supabase (PKCE):** menos configuración, pero el enlace solo funciona en el mismo navegador donde se pidió.
- **Autenticación propia:** más riesgo y nada que ganar.
- **Sacar el usuario del email:** revelaría un dato personal en una dirección pública.

## Riesgos y pendientes
- **Entrega de los mails sin dominio propio:** Brevo reemplaza un remitente `@gmail.com` por una dirección suya; Gmail, Yahoo y Outlook desconfían más de esos mensajes y pueden mandarlos a spam. Para un portafolio es aceptable (la pantalla avisa que se revise esa carpeta). Un dominio propio con DKIM y DMARC lo resuelve.
- **Servicios de correo que abren los enlaces por su cuenta** (por ejemplo, para revisar que no sean peligrosos) pueden gastar el token antes que la persona. El aviso del login lo cubre y se pide otro mail; si se ve seguido, se resuelve con una pantalla intermedia con un botón.
- **Cuentas falsas:** crearlas es más fácil que con GitHub o Google. La confirmación y el tope por hora frenan lo masivo, pero un voto por persona en la reseña de la semana es más fácil de inflar. El captcha es el siguiente paso si se nota.
- **Todavía no hay** cambiar el email o la contraseña desde `/perfil`, ni borrar la cuenta desde la web (hoy se pide por GitHub).

## Cómo se verifica
- pgTAP (`npx supabase test db`): `signup_email.test.sql` (9 pruebas): con nombre, sin nombre, nombre de un carácter o en blanco, y que dos altas sin nombre no choquen.
- Vitest: `src/lib/auth` (esquemas, errores traducidos, `redirect`, interruptor), `src/app/auth/confirm/route.test.ts` (tipos válidos, `next` externo, token vencido, excepciones), los componentes de `src/components/auth`, las páginas nuevas (404 apagado, `noindex`) y los textos de privacidad y términos.
- e2e (`e2e/email-auth.spec.ts`): detecta si el interruptor está prendido; apagado, comprueba el 404 y que `/login` no cambia; prendido, recorre validaciones, mostrar y ocultar la contraseña, el aviso de enlace vencido y 375 px sin desborde. No se envía ningún mail real.
- Prueba manual con la bandeja de mails local (`http://127.0.0.1:54324`): registro, confirmación desde otro navegador, ingreso, email sin confirmar, el mismo email otra vez, recuperación y enlace usado dos veces. La prueba con un mail real se hace al terminar la guía de SMTP.
