import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Candidate, Winner } from "./types";
import { weekStartInstant, weekStartOf } from "./week";

type ReviewRow = {
  id: string;
  user_id: string;
  body: string;
  rating: number | null;
  created_at: string;
  profiles: { username: string } | null;
  games: { slug: string; title: string } | null;
};

type WinnerRow = { week_start: string; review_id: string; vote_count: number };

function toCandidate(row: ReviewRow): Candidate {
  return {
    id: row.id,
    user_id: row.user_id,
    body: row.body,
    rating: row.rating,
    created_at: row.created_at,
    author: row.profiles,
    game: row.games,
  };
}

// La reseña que la persona votó esta semana, o null (también sin sesión).
export async function getMyVote(): Promise<{ review_id: string } | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("review_votes")
    .select("review_id")
    .eq("week_start", weekStartOf())
    .maybeSingle();

  return data ? { review_id: (data as { review_id: string }).review_id } : null;
}

// Las reseñas que compiten esta semana: escritas desde el lunes, de juegos publicados. Sin conteo de votos.
export async function listWeekCandidates(): Promise<Candidate[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, user_id, body, rating, created_at, profiles(username), games!inner(slug, title, status)")
    .gte("created_at", weekStartInstant(weekStartOf()))
    .eq("games.status", "published")
    .order("created_at", { ascending: false });

  return ((data ?? []) as unknown as ReviewRow[]).map(toCandidate);
}

// Las ganadoras de las semanas ya terminadas, la más reciente primero.
export async function listWinners(limit = 12): Promise<Winner[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("weekly_winners")
    .select("week_start, review_id, vote_count")
    .order("week_start", { ascending: false })
    .limit(limit);
  const winners = (data ?? []) as WinnerRow[];
  if (winners.length === 0) return [];

  const { data: rows } = await supabase
    .from("reviews")
    .select("id, user_id, body, rating, created_at, profiles(username), games(slug, title)")
    .in(
      "id",
      winners.map((w) => w.review_id),
    );
  const reviews = new Map(((rows ?? []) as unknown as ReviewRow[]).map((r) => [r.id, r]));

  return winners.flatMap((w) => {
    const review = reviews.get(w.review_id);
    return review ? [{ week_start: w.week_start, vote_count: w.vote_count, review: toCandidate(review) }] : [];
  });
}

// La reseña destacada: la ganadora de la última semana cerrada.
export async function getFeaturedReview(): Promise<Winner | null> {
  return (await listWinners(1))[0] ?? null;
}

// De estas reseñas, cuáles ganaron alguna semana (para la marca en la ficha del juego).
export async function listWinningReviewIds(reviewIds: string[]): Promise<Set<string>> {
  if (reviewIds.length === 0) return new Set();

  const supabase = await createClient();
  const { data } = await supabase.from("weekly_winners").select("review_id").in("review_id", reviewIds);

  return new Set(((data ?? []) as { review_id: string }[]).map((w) => w.review_id));
}
