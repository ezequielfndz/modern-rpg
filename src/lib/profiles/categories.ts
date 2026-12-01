// Categorías de juegos favoritos. Es la única lista en el código; la base de datos
// repite los mismos ids en un check de public.favorite_games.
export const FAVORITE_CATEGORIES = [
  { id: "historia", label: "Mejor historia" },
  { id: "jugabilidad", label: "Mejor jugabilidad" },
  { id: "banda_sonora", label: "Mejor banda sonora" },
  { id: "mundo", label: "Mejor mundo" },
] as const;

export type CategoryId = (typeof FAVORITE_CATEGORIES)[number]["id"];

export function isCategoryId(value: unknown): value is CategoryId {
  return FAVORITE_CATEGORIES.some((category) => category.id === value);
}
