// Valida el parámetro "next" que vuelve del login para evitar redirecciones a sitios externos.
// Solo acepta rutas internas: empiezan con "/", no con "//", y no llevan barras invertidas
// ni caracteres de control (los navegadores ignoran tabs y saltos de línea, y "/\t/x.com"
// terminaría apuntando a "//x.com").
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";

  for (const char of next) {
    if (char === "\\" || char.charCodeAt(0) < 0x20) return "/";
  }

  return next;
}
