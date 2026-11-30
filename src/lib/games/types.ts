// Fila de public.games tal como la usa el panel de administración.
export type GameRow = {
  id: string;
  slug: string;
  title: string;
  studio: string;
  release_year: number;
  platforms: string[];
  genres: string[];
  review_body: string;
  rating: number;
  cover_path: string | null;
};

// Resultado de createGame y updateGame (ver actions.ts).
export type SaveResult =
  | { ok: true; slug: string }
  | { ok: false; errors: Record<string, string[]> };
