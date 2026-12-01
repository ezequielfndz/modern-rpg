import type { CategoryId } from "./categories";

// Lo que se muestra en la página pública /u/<usuario>.
export type PublicProfile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  favorite_characters: string[];
  created_at: string;
};

// Una reseña propia, con el juego al que pertenece.
export type ProfileReview = {
  id: string;
  rating: number | null;
  body: string;
  created_at: string;
  game: { slug: string; title: string };
};

export type FavoriteGame = {
  category: CategoryId;
  game: { slug: string; title: string; cover_path: string | null };
};

// Resultado de saveProfile (ver actions.ts).
export type SaveProfileResult =
  | { ok: true; username: string }
  | { ok: false; errors: Record<string, string[]> };
