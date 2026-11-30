import { createPublicClient } from "@/lib/supabase/public";
import type { GamePublic, GameSummary } from "./types";

const SUMMARY_COLUMNS =
  "id, slug, title, studio, release_year, platforms, genres, rating, cover_path, is_placeholder";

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
    .select(`${SUMMARY_COLUMNS}, review_body`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error("No se pudo cargar el juego.");
  return (data as GamePublic | null) ?? null;
}

export async function listSlugs(): Promise<string[]> {
  const { data } = await createPublicClient().from("games").select("slug");
  return (data ?? []).map((row: { slug: string }) => row.slug);
}
