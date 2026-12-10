import { safeNextPath } from "./next-path";

// Dirección a la que vuelve el mail. Siempre lleva un query (?next=...) porque las plantillas
// de Supabase le agregan el token con "&" (ver supabase/templates/).
export function confirmRedirect(origin: string, next: string): string {
  return `${origin}/auth/confirm?next=${encodeURIComponent(safeNextPath(next))}`;
}

// Suma ?next=... a un enlace interno, para no perder a dónde volver. Sin destino, no agrega nada.
export function withNext(path: string, next: string): string {
  const safe = safeNextPath(next);
  return safe === "/" ? path : `${path}?next=${encodeURIComponent(safe)}`;
}
