import { createPublicClient } from "@/lib/supabase/public";
import { FAVORITE_CATEGORIES, isCategoryId } from "./categories";
import { isValidUsername } from "./schema";
import type { FavoriteGame, ProfileReview, PublicProfile } from "./types";

// Supabase puede devolver una relación como objeto o como lista de un elemento.
function one<T>(value: T | T[] | null | undefined): T | null {
  return (Array.isArray(value) ? value[0] : value) ?? null;
}

const PROFILE_COLUMNS = "id, username, display_name, avatar_url, bio, favorite_characters, created_at";

export async function getProfileByUsername(username: string): Promise<PublicProfile | null> {
  // Si el formato es inválido no hace falta preguntarle a la base: no puede existir.
  if (!isValidUsername(username)) return null;

  const { data, error } = await createPublicClient()
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("username", username)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar el perfil.");
  return (data as PublicProfile | null) ?? null;
}

// Para la página de edición: el perfil de quien tiene la sesión, buscado por su id.
export async function getProfileById(id: string): Promise<PublicProfile | null> {
  const { data, error } = await createPublicClient()
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar el perfil.");
  return (data as PublicProfile | null) ?? null;
}

type ReviewRow = {
  id: string;
  rating: number | null;
  body: string;
  created_at: string;
  games: { slug: string; title: string } | { slug: string; title: string }[] | null;
};

export async function listProfileReviews(userId: string): Promise<ProfileReview[]> {
  const { data, error } = await createPublicClient()
    .from("reviews")
    .select("id, rating, body, created_at, games(slug, title)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error("No se pudieron cargar las reseñas.");

  const reviews: ProfileReview[] = [];
  for (const row of (data ?? []) as unknown as ReviewRow[]) {
    const game = one(row.games);
    if (!game) continue;
    reviews.push({
      id: row.id,
      rating: row.rating,
      body: row.body,
      created_at: row.created_at,
      game: { slug: game.slug, title: game.title },
    });
  }
  return reviews;
}

type FavoriteRow = {
  category: string;
  games:
    | { slug: string; title: string; cover_path: string | null }
    | { slug: string; title: string; cover_path: string | null }[]
    | null;
};

// Los favoritos salen en el orden de FAVORITE_CATEGORIES; las categorías desconocidas
// (por ejemplo, de una versión vieja del sitio) se ignoran.
export async function listFavorites(userId: string): Promise<FavoriteGame[]> {
  const { data, error } = await createPublicClient()
    .from("favorite_games")
    .select("category, games(slug, title, cover_path)")
    .eq("user_id", userId);
  if (error) throw new Error("No se pudieron cargar los favoritos.");

  const favorites: FavoriteGame[] = [];
  for (const row of (data ?? []) as unknown as FavoriteRow[]) {
    const game = one(row.games);
    if (!isCategoryId(row.category) || !game) continue;
    favorites.push({ category: row.category, game });
  }
  const order = FAVORITE_CATEGORIES.map((category) => category.id);
  return favorites.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
}
