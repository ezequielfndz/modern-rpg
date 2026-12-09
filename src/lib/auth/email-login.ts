// El ingreso con email se muestra solo con NEXT_PUBLIC_EMAIL_LOGIN=1, o sea, cuando el correo
// ya está configurado en Supabase (ver docs/guias/registro-con-email.md). Así el formulario
// nunca aparece antes de funcionar.
export function isEmailLoginEnabled(): boolean {
  return process.env.NEXT_PUBLIC_EMAIL_LOGIN === "1";
}
