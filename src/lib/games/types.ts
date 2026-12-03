// Fila de public.games tal como la usa el panel de administración.
// rating y review_body son null en los juegos propuestos por la comunidad que el editor todavía no reseñó.
export type GameRow = {
  id: string;
  slug: string;
  title: string;
  studio: string;
  release_year: number;
  platforms: string[];
  genres: string[];
  review_body: string | null;
  rating: number | null;
  cover_path: string | null;
  from_community?: boolean;
};

// Resultado de createGame y updateGame (ver actions.ts).
export type SaveResult =
  | { ok: true; slug: string }
  | { ok: false; errors: Record<string, string[]> };

// Lo que muestra el listado público.
export type GameSummary = {
  id: string;
  slug: string;
  title: string;
  studio: string;
  release_year: number;
  platforms: string[];
  genres: string[];
  rating: number | null;
  cover_path: string | null;
  is_placeholder: boolean;
  from_community?: boolean;
};

// Lo que muestra la página de un juego.
export type GamePublic = GameSummary & {
  review_body: string | null;
  proposed_by_username: string | null;
};
