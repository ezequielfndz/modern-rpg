import { createPublicClient } from "@/lib/supabase/public";
import type { GamePublic, GameSummary } from "./types";

const SUMMARY_COLUMNS =
  "id, slug, title, studio, release_year, platforms, genres, rating, cover_path, is_placeholder, from_community";

// El cliente público solo ve los juegos publicados (lo asegura la política de la tabla).
export async function listGames(): Promise<GameSummary[]> {
  const { data, error } = await createPublicClient()
    .from("games")
    .select(SUMMARY_COLUMNS)
    .order("title", { ascending: true });
  if (error) throw new Error("No se pudieron cargar los juegos.");
  return (data ?? []) as GameSummary[];
}

export async function getGameBySlug(slug: string): Promise<GamePublic | null> {
  const { data, error } = await createPublicClient()
    .from("games")
    .select(`${SUMMARY_COLUMNS}, review_body, proposer:profiles!proposed_by(username)`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar el juego.");
  if (!data) return null;

  const { proposer, ...game } = data as unknown as GamePublic & { proposer: { username: string } | null };
  return { ...game, proposed_by_username: proposer?.username ?? null };
}

// Para el sitemap: solo los juegos con puntaje del editor. Los demás son fichas sin reseña propia.
export async function listSlugs(): Promise<string[]> {
  const { data } = await createPublicClient().from("games").select("slug").not("rating", "is", null);
  return (data ?? []).map((row: { slug: string }) => row.slug);
}
