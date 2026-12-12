import { createClient } from "@/lib/supabase/server";
import type { AdminQuestionDetail, AdminQuestionRow } from "./admin";

type Row = { id: string; body: string; published: boolean; game_id: string | null; game: { title: string } | { title: string }[] | null };

// Todas las preguntas, publicadas y borradores. Solo las puede leer el administrador (lo exige la base).
export async function listAdminQuestions(): Promise<AdminQuestionRow[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trivia_questions")
    .select("id, body, published, game_id, game:games(title)")
    .order("created_at", { ascending: false });
  if (error) return null;

  return ((data ?? []) as Row[]).map((row) => {
    const game = Array.isArray(row.game) ? row.game[0] : row.game;
    return { id: row.id, body: row.body, published: row.published, game_id: row.game_id, game_title: game?.title ?? null };
  });
}

export async function getAdminQuestion(id: string): Promise<AdminQuestionDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("trivia_questions")
    .select("id, body, options, correct_index, explanation, game_id, published")
    .eq("id", id)
    .maybeSingle();
  return (data as AdminQuestionDetail | null) ?? null;
}

export async function listGameOptions(): Promise<{ id: string; title: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("games").select("id, title").order("title", { ascending: true });
  return (data ?? []) as { id: string; title: string }[];
}
