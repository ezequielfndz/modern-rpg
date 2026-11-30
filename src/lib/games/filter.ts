import type { GameSummary } from "./types";

// Minúsculas y sin tildes: "Pokémon" y "pokemon" son lo mismo.
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

// Busca el texto en título, estudio y géneros, y opcionalmente exige un género.
// Compara con includes (no con expresiones regulares), así que cualquier carácter es seguro.
export function filterGames(
  games: GameSummary[],
  opts: { query: string; genre: string | null },
): GameSummary[] {
  const query = normalize(opts.query);
  const genre = opts.genre ? normalize(opts.genre) : null;

  return games.filter((game) => {
    if (genre && !game.genres.some((g) => normalize(g) === genre)) return false;
    if (!query) return true;
    const haystack = normalize([game.title, game.studio, ...game.genres].join(" "));
    return haystack.includes(query);
  });
}

// Géneros disponibles para el selector, sin repetir y en orden alfabético.
export function listGenres(games: GameSummary[]): string[] {
  return [...new Set(games.flatMap((g) => g.genres))].sort((a, b) => a.localeCompare(b, "es"));
}
