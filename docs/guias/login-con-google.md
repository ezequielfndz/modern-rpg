# Activar el acceso con Google

El código ya está listo. El botón «Continuar con Google» aparece cuando `NEXT_PUBLIC_GOOGLE_LOGIN=1`, así que se activa al final, cuando el resto funciona. Los nombres de los menús de Google cambian de vez en cuando; si algo no coincide, buscá el equivalente.

**El secreto del cliente de Google se pega solo en el panel de Supabase.** No va en el repositorio, ni en `.env`, ni en el chat.

## 1. Proyecto y pantalla de consentimiento (Google Cloud)
1. Entrá a <https://console.cloud.google.com> y creá un proyecto llamado «Modern RPG».
2. Abrí **APIs y servicios → Pantalla de consentimiento de OAuth** (o **Google Auth Platform**).
3. Tipo de usuario: **Externo**. Nombre de la aplicación: «Modern RPG». Completá el correo de asistencia y el de contacto.
4. Dominios autorizados: `mevzluugqkkdksxmtvbh.supabase.co` (el dominio de tu proyecto de Supabase) y `modern-rpg.vercel.app`.
   Página principal: `https://modern-rpg.vercel.app`. Política de privacidad: `https://modern-rpg.vercel.app/privacidad`. Condiciones del servicio: `https://modern-rpg.vercel.app/terminos`. Esas dos páginas tienen que estar desplegadas antes de publicar la aplicación.
5. Permisos (scopes): `openid`, `.../auth/userinfo.email` y `.../auth/userinfo.profile`. Son los básicos y no requieren verificación.
6. **Publicá la aplicación** (estado «En producción»). Si queda en «Pruebas», solo entran los usuarios de prueba que cargues a mano.

## 2. Credenciales
1. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web**.
2. Orígenes autorizados de JavaScript: `https://modern-rpg.vercel.app` y `http://localhost:3000`.
3. URI de redireccionamiento autorizados: `https://mevzluugqkkdksxmtvbh.supabase.co/auth/v1/callback`.
4. Guardá y copiá el **ID de cliente** y el **Secreto de cliente**.

## 3. Supabase
1. Panel de tu proyecto → **Authentication → Sign In / Providers → Google**.
2. Activalo, pegá el ID de cliente y el secreto, y guardá.
3. **Authentication → URL Configuration**: comprobá que el Site URL y las Redirect URLs incluyen `https://modern-rpg.vercel.app/**` y `http://localhost:3000/**` (ya están por GitHub).

## 4. Encender el botón
1. En `.env.local`: `NEXT_PUBLIC_GOOGLE_LOGIN=1` y reiniciá `npm run dev`.
2. En Vercel → **Settings → Environment Variables**: agregá `NEXT_PUBLIC_GOOGLE_LOGIN` con valor `1` y volvé a desplegar. Las variables `NEXT_PUBLIC_` se incorporan al compilar, así que hace falta un deploy nuevo.

## 5. Probar
- Entrá con una cuenta de Google que no hayas usado: se crea el perfil con el nombre de la cuenta, el avatar de Google y un usuario sacado del nombre (se puede cambiar en `/perfil`).
- Salí y volvé a entrar con GitHub usando el mismo email: Supabase vincula las identidades con el mismo email verificado, así que no se duplica la cuenta.
- Si el botón da «No se pudo iniciar el acceso», el proveedor no está activado en Supabase o las direcciones de retorno no coinciden.
