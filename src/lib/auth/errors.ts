// Traduce los errores de Supabase Auth a mensajes en español. Nunca se muestra el texto
// original: puede revelar datos (por ejemplo, si un email existe) o salir en inglés.

export type AuthErrorLike = { code?: string; name?: string; message?: string; status?: number };
export type AuthContext = "login" | "register" | "recover" | "reset";

const GENERIC = "No pudimos completar la acción. Probá de nuevo.";
const RATE_LIMIT = "Hiciste muchos intentos. Esperá un rato y probá de nuevo.";
const MAIL_FAILED = "No pudimos enviar el mail ahora. Probá de nuevo en un rato.";
const EXPIRED = "El enlace venció. Pedí uno nuevo.";

const RATE_LIMIT_CODES = ["over_email_send_rate_limit", "over_request_rate_limit"];

export function authErrorMessage(error: AuthErrorLike | null | undefined, context: AuthContext): string {
  if (!error) return GENERIC;
  const { code } = error;

  if (error.status === 429 || (code && RATE_LIMIT_CODES.includes(code))) return RATE_LIMIT;
  if (code === "invalid_credentials" && context === "login") return "Email o contraseña incorrectos.";
  if (code === "email_not_confirmed") return "Todavía no confirmaste tu email.";
  // Supabase no pudo entregar el mail al correo propio (SMTP). Se reconoce por el mensaje, no se muestra.
  if (/error sending .* email/i.test(error.message ?? "")) return MAIL_FAILED;
  if (code === "weak_password") return "La contraseña es muy débil. Probá con una más larga.";
  if (code === "same_password" && context === "reset") return "Elegí una contraseña distinta a la anterior.";
  if (code === "otp_expired" || isSessionMissing(error)) return EXPIRED;

  return GENERIC;
}

// Pasa cuando se abre /restablecer sin un enlace válido: no hay sesión de recuperación.
export function isSessionMissing(error: AuthErrorLike | null | undefined): boolean {
  return error?.name === "AuthSessionMissingError" || error?.code === "session_not_found";
}

export function isUnconfirmed(error: AuthErrorLike | null | undefined): boolean {
  return error?.code === "email_not_confirmed";
}

// Texto que muestra /login según el parámetro ?error. Sin parámetro, no hay mensaje.
export function loginErrorMessage(error: string | string[] | undefined): string | null {
  const code = Array.isArray(error) ? error[0] : error;
  if (!code) return null;
  if (code === "enlace") return "Ese enlace venció o ya se usó. Pedí uno nuevo.";
  return "No se pudo completar el inicio de sesión. Intenta de nuevo.";
}
