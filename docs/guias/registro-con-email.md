# Guía: dejar andando el registro con email

Esto se hace **una sola vez**, en los paneles de Supabase, del proveedor de correo y de Vercel. El código ya viene listo; el formulario de email aparece recién cuando prendés la variable del paso 6.

## Antes de empezar: qué esperar del correo

Supabase, con su correo por defecto, solo envía a miembros de tu organización y 2 mails por hora. No sirve para gente real, así que hace falta un **SMTP propio**. Cuando lo guardás, Supabase aplica un tope de **30 mails por hora** (se puede subir en *Authentication → Rate Limits*). Alcanza de sobra para un portafolio.

**Sin dominio propio, los mails pueden llegar a spam.** Con Brevo podés enviar desde una dirección `@gmail.com`, pero Brevo la reemplaza por una suya y Gmail, Yahoo y Outlook desconfían más de esos mensajes. Para un portafolio es aceptable (la pantalla de registro ya avisa que se revise la carpeta de spam). Si más adelante querés que lleguen siempre a la bandeja de entrada, hace falta un dominio propio con DKIM y DMARC; no es obligatorio hoy.

## 1. Cuenta en Brevo (plan gratuito)

1. Creá la cuenta en brevo.com con tu email.
2. Entrá a *SMTP y API* (menú de tu cuenta) → pestaña *SMTP*. Anotá el **servidor** (`smtp-relay.brevo.com`), el **puerto** (587) y tu **login**.
3. Generá una **clave SMTP** (*Generar una nueva clave SMTP*). Se muestra una sola vez: guardala en tu gestor de contraseñas. **No la pegues en el repo ni en el chat.**
4. En *Remitentes, dominios e IP dedicadas → Remitentes*, agregá un remitente (tu email, con un nombre como «Modern RPG») y confirmalo con el mail que te llega. Verás avisos de DKIM y DMARC: es lo esperado sin dominio propio y no impide enviar.
5. **Desactivá el bloqueo de IP para claves SMTP.** En *Settings → Seguridad → IP autorizadas*, en la fila **Claves SMTP**, tocá **Desactivar para claves SMTP**. Brevo bloquea por defecto las IP que no conoce y las de Supabase cambian, así que sin este paso los mails fallan con el error `525 5.7.1 Unauthorized IP address`. Tu cuenta sigue protegida por la clave SMTP: guardala bien y no la compartas.

## 2. Cargar el SMTP en Supabase

1. Panel de Supabase → tu proyecto → *Authentication* → *Emails* → pestaña *SMTP Settings*.
2. Activá *Enable custom SMTP* y completá: *Sender email* (el remitente confirmado en Brevo), *Sender name* («Modern RPG»), *Host* (`smtp-relay.brevo.com`), *Port* (587), *Username* (tu login de Brevo) y *Password* (la clave SMTP).
3. Guardá.

## 3. Confirmación de email y contraseña mínima

1. *Authentication* → *Sign In / Providers* → *Email*: dejá activado **Confirm email** y poné **Minimum password length = 8**.
2. Si ves la opción de requisitos de contraseña, no hace falta exigir símbolos ni mayúsculas.

## 4. Las dos plantillas de mail

1. *Authentication* → *Emails* → *Templates*.
2. **Confirm signup**: *Subject* `Confirmá tu email en Modern RPG`. En el cuerpo pegá el contenido completo de `supabase/templates/confirmacion.html` del repo.
3. **Reset password**: *Subject* `Elegí una contraseña nueva en Modern RPG`. Pegá el contenido de `supabase/templates/recuperacion.html`.
4. Guardá cada una. Las plantillas usan `{{ .RedirectTo }}` y `{{ .TokenHash }}`: no las edites.

## 5. Direcciones permitidas

1. *Authentication* → *URL Configuration*.
2. *Site URL*: `https://modern-rpg.vercel.app`.
3. *Redirect URLs*: agregá `https://modern-rpg.vercel.app/**`. Si usás previews de Vercel, sumá también su patrón (`https://*-ezequielfndz.vercel.app/**`, con tu nombre de equipo real).

## 6. Prender el formulario en Vercel

1. Vercel → proyecto → *Settings* → *Environment Variables*: `NEXT_PUBLIC_EMAIL_LOGIN` = `1` (Production y Preview).
2. Volvé a desplegar (*Deployments* → último → *Redeploy*). Las variables `NEXT_PUBLIC_` se incorporan al construir, así que sin redeploy no se ven.

## 7. Probar con un mail real

1. En producción, andá a `/registro` y creá una cuenta con un email tuyo.
2. Revisá la bandeja **y el spam**. Tocá el botón del mail.
3. Probá abrir el enlace en **otro dispositivo o navegador**: tiene que funcionar igual.
4. Probá «Olvidé mi contraseña» y entrá con la contraseña nueva.

## Si algo falla

- **No llega el mail**: revisá en Supabase *Authentication → Logs* si el envío dio error, y en Brevo *Transaccional → Logs*. Un error de autenticación casi siempre es una clave SMTP mal copiada.
- **«No pudimos enviar el mail ahora» al registrarte**: Supabase no pudo entregarle el mail a Brevo. El motivo real está en *Logs → Auth*: tildá **Auth**, abrí la fila con error y mirá **Raw JSON**, campo `error`. Los más comunes: `525 5.7.1 Unauthorized IP address` (falta el paso 5 de Brevo), `535 Authentication failed` (usuario o clave SMTP mal puestos) o un remitente que no coincide con el verificado.
- **«Hiciste muchos intentos»**: llegaste al tope de mails por hora; esperá o subilo en *Rate Limits*.
- **El enlace dice que venció**: pedí otro desde la pantalla de ingreso («Reenviar»).
- **Quedó sin SMTP y querés apagarlo**: sacá la variable de Vercel y volvé a desplegar; los botones de GitHub y Google siguen andando.
