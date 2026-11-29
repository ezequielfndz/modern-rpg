// Convierte un título en un slug para la URL: "Pokémon Ñandú" -> "pokemon-nandu".
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Devuelve un slug que no esté en `taken`, agregando -2, -3... si hace falta.
export function uniqueSlug(title: string, taken: readonly string[]): string {
  const base = slugify(title) || "juego";
  const used = new Set(taken);
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}
