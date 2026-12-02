import { createPublicClient } from "@/lib/supabase/public";
import type { ReviewItem } from "./types";

type Profile = { display_name: string | null; username: string | null };

type Row = {
  id: string;
  user_id: string;
  rating: number | null;
  body: string;
  created_at: string;
  profiles: Profile | Profile[] | null;
};

export async function listReviews(gameId: string): Promise<ReviewItem[]> {
  const { data, error } = await createPublicClient()
    .from("reviews")
    .select("id, user_id, rating, body, created_at, profiles(display_name, username)")
    .eq("game_id", gameId)
    .order("created_at", { ascending: false });
  if (error) throw new Error("No se pudieron cargar las reseñas.");

  return ((data ?? []) as unknown as Row[]).map((row) => {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      user_id: row.user_id,
      author: profile?.display_name ?? null,
      username: profile?.username ?? null,
      rating: row.rating,
      body: row.body,
      created_at: row.created_at,
    };
  });
}
