# Registro e inicio de sesión con email: diseño

Fecha: 2026-12-09. Estado: para aprobar. Fase: 8 bis (acceso por email).

## Intención
Hoy se entra con GitHub o Google. Mucha gente que juega no usa ninguno de los dos, o no quiere atar su cuenta a ellos. Se suma un tercer modo, con **email y contraseña**, para que cualquiera pueda registrarse y la comunidad no dependa de otro servicio. Ezequiel quiere un proyecto lo más completo posible, y esta pieza se nota en el portafolio (auth completo: registro, confirmación, recuperación).

## Metas
- Registrarse con nombre (opcional), email, contraseña y aceptación de términos.
- Confirmar el email antes de poder entrar.
- Entrar con email y contraseña y recuperar la contraseña olvidada.
- Que quien se registra por email llegue al mismo sitio que quien entra por GitHub o Google: mismo perfil, mismas reglas, mismas insignias.
- Que el formulario nunca se vea en producción antes de que el envío de mails funcione.

## No metas (por ahora)
- Captcha (decisión de Ezequiel: se evalúa más adelante según el flujo real; ver «Dónde entraría»).
- Enlace mágico o código por mail, doble factor, cambiar email o contraseña desde `/perfil`, borrar la cuenta, avisos por mail (notificaciones).
- Tablas de usuarios propias: lo hace Supabase Auth.

## Restricciones
- El correo por defecto de Supabase solo envía a miembros de la organización y 2 mails por hora: no sirve. Hace falta un SMTP propio. Con SMTP propio, Supabase aplica 30 mails por hora por defecto (se puede subir). Fuente: [documentación de Supabase](https://supabase.com/docs/guides/auth/auth-smtp).
- No hay dominio propio para el sitio (hoy `modern-rpg.vercel.app`): el proveedor de SMTP tiene que dejar verificar un remitente sin dominio.
- El email nunca es público ni se usa para armar el nombre de usuario.
- Mismas reglas de siempre: `getCurrentUser()` en el servidor, textos en español con voseo, contraste 4.5:1, 375 px, claro y oscuro, tests primero.

## Approaches considerados
1. **Email y contraseña con confirmación, enlaces con `token_hash` (elegido).** Lo conocido por todos, suma «Olvidé mi contraseña». El enlace del mail apunta a una ruta nuestra (`/auth/confirm`) que valida el token, así que funciona abierto en otro dispositivo o navegador.
2. **Enlace mágico o código por mail, sin contraseña.** Una sola pantalla, pero cada ingreso gasta un mail, y con el tope de 30 por hora se satura. Descartado por Ezequiel.
3. **Enlaces por defecto de Supabase (PKCE).** Menos configuración, pero el enlace solo funciona en el mismo navegador donde se pidió: quien se registra en la computadora y abre el mail en el celular falla. Descartado.
4. **Autenticación propia.** Más riesgo y nada que ganar. Descartado.

## Decisiones
- **Rutas nuevas:** `/registro`, `/recuperar` (pedir el enlace), `/restablecer` (elegir contraseña nueva, exige sesión de recuperación) y `/auth/confirm` (GET: valida `token_hash` y `type`).
- **`/login`** suma debajo de los botones de proveedores el separador «o con tu email» y el formulario, con «Olvidé mi contraseña» y «¿No tenés cuenta? Registrate». Todas las páginas nuevas llevan `robots: noindex`.
- **Formularios en el navegador** con el cliente de Supabase (como ya hace `LoginButtons`), validados con zod: email válido; contraseña de 8 a 72 caracteres; nombre de 2 a 40 si se completa; términos aceptados; repetir contraseña en `/restablecer`.
- **Contraseña mínima de 8** también del lado de Supabase (`minimum_password_length` en `config.toml` y en el panel).
- **Registro:** `signUp` con `data: { full_name, terms_accepted_at }`. El trigger `handle_new_user` ya lee `full_name`; sin nombre queda «jugador» más un sufijo y la persona lo cambia en `/perfil`. **No se necesita migración**, solo pruebas pgTAP que fijen que un alta por email sin nombre no deriva el usuario del email y que con nombre sí lo toma.
- **Confirmación:** `/auth/confirm` acepta solo `type` `email` y `recovery`, valida `next` con `safeNextPath` y, si falla, manda a `/login?error=enlace`. Tras confirmar un registro vuelve a donde estaba; tras una recuperación, a `/restablecer`.
- **Mensajes en español y sin filtrar datos:** un solo texto para «email o contraseña incorrectos»; «todavía no confirmaste tu email» con botón **Reenviar** (con espera de 60 segundos); registrar un email que ya existe muestra el mismo «Revisá tu correo» (así no se revela quién tiene cuenta). Un helper traduce los códigos de error de Supabase.
- **Mismo email que otra cuenta:** Supabase vincula identidades con el mismo email verificado; entrar con Google y con email lleva al mismo perfil.
- **Plantillas de mail** (confirmación y recuperación) en `supabase/templates/`, que se usan en local y se pegan tal cual en el panel de Supabase. El correo de prueba local (Inbucket) permite ver los mails sin enviar nada.
- **Interruptor:** el formulario aparece solo si `NEXT_PUBLIC_EMAIL_LOGIN=1`, igual que ya se hace con Google. Se prende en Vercel cuando el SMTP y las plantillas estén listos.
- **Proveedor de mails (mi propuesta):** Brevo, que tiene plan gratuito y permite verificar un remitente sin dominio propio. Lo confirmo al escribir la guía, antes de que la sigas.
- **Legal:** `/privacidad` suma el email y la contraseña (guardada cifrada por Supabase, que nosotros no vemos) y al servicio que envía los mails; `/terminos` aclara que hay que confirmar un email real.

## Lo que hace Ezequiel (una vez)
1. Crear la cuenta del proveedor de SMTP y verificar el remitente.
2. En Supabase: cargar el SMTP, activar «Confirm email», fijar el mínimo de contraseña en 8, pegar las dos plantillas y agregar `https://modern-rpg.vercel.app/auth/confirm` a las URL permitidas.
3. En Vercel: `NEXT_PUBLIC_EMAIL_LOGIN=1` y volver a desplegar.
Todo con una guía paso a paso (`docs/guias/registro-con-email.md`).

## Dónde entraría el captcha
Supabase lo soporta en el registro, el ingreso y la recuperación (Turnstile o hCaptcha). Cuando se decida: activarlo en el panel y agregar el widget en los tres formularios. Los formularios quedan con un lugar previsto para eso, sin construirlo ahora.

## Cómo se divide (tareas)
- **53:** configuración local (`config.toml`, plantillas), pruebas pgTAP del alta por email y la guía de configuración.
- **54:** lógica: esquemas zod, traductor de errores y la ruta `/auth/confirm`.
- **55:** pantallas: formulario de ingreso, `/registro`, `/recuperar`, `/restablecer`, interruptor y e2e.
- **56:** privacidad y términos, ADR 0015, ROADMAP y README.

## Qué queda para quien construya
Textos exactos de los formularios, estilos (mismos componentes de siempre), nombres de los componentes y la espera del botón «Reenviar».

## Riesgos
- Con 30 mails por hora, una ráfaga de registros reales o falsos puede dejar gente sin mail: se ve en el panel de Supabase y se puede subir el tope; el captcha lo resuelve de fondo.
- Los mails de proveedores gratuitos pueden caer en spam: la guía lo menciona y el texto de la pantalla avisa que se revise esa carpeta.
