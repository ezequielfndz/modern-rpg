# 0002. Acceso solo con GitHub y Google

Fecha: 2026-11-29
Estado: aceptada

## Contexto

Los visitantes pueden reseñar y puntuar, pero para eso deben registrarse. El diseño pide confirmación por correo contra spam, y el servicio de correo integrado de Supabase tiene límites muy bajos, pensados solo para pruebas.

## Decisión

El acceso es solo con GitHub y Google. No se ofrece email y contraseña en esta etapa.

## Alternativas descartadas

- **Email y contraseña con el correo integrado de Supabase:** los registros reales empezarían a fallar por los límites de envío.
- **Email y contraseña con un servicio de correo propio:** requiere configurar un servicio externo y un dominio propio, que todavía no existe.

## Consecuencias

- Se reducen las cuentas falsas y no hay contraseñas que guardar.
- Se agrega email y contraseña más adelante, solo cuando haya un servicio de correo configurado.
- Hay que crear una app OAuth en GitHub y un cliente OAuth en Google, y registrar las URL de redirección de desarrollo y de producción.
