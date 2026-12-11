import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { DAILY_RUNS } from "./constants";
import { todayStartInstant } from "./day";
import { runIdSchema } from "./schema";
import type {
  Availability,
  QuestionState,
  RunAnswer,
  RunSummary,
  TotalRankingRow,
  WeeklyRankingRow,
} from "./types";

type QuestionRow = { pos: number; total: number; body: string; options: string[]; seconds_left: number | string };
type RunRow = { id: string; score: number; correct_count: number; started_at: string; finished_at: string | null };
type AnswerRow = {
  pos: number;
  body: string;
  options: string[];
  correct_pos: number;
  chosen: number | null;
  correct: boolean | null;
  points: number | null;
  bonus: number | null;
  streak_bonus: number | null;
  elapsed_ms: number | null;
  explanation: string | null;
};
type PersonRow = {
  place: number | string;
  user_id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  score: number;
};

// La pregunta en juego de una partida. Si la partida ya terminó (o termina al cerrar una vencida) no hay pregunta.
export async function getQuestion(runId: string): Promise<QuestionState> {
  if (!runIdSchema.safeParse(runId).success) return { status: "missing" };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("trivia_question", { p_run: runId });
  if (error) return { status: "missing" };

  const row = (Array.isArray(data) ? data[0] : data) as QuestionRow | undefined;
  if (!row) return { status: "finished" };

  return {
    status: "question",
    question: {
      pos: row.pos,
      total: row.total,
      body: row.body,
      options: row.options,
      secondsLeft: Number(row.seconds_left),
    },
  };
}

// Una partida propia. Las respuestas solo aparecen cuando ya terminó. Devuelve null si no existe o no es tuya.
export async function getRunSummary(runId: string): Promise<RunSummary | null> {
  if (!runIdSchema.safeParse(runId).success) return null;

  const supabase = await createClient();
  const { data: run } = await supabase
    .from("trivia_runs")
    .select("id, score, correct_count, started_at, finished_at")
    .eq("id", runId)
    .maybeSingle();
  if (!run) return null;
  const r = run as RunRow;

  let answers: RunAnswer[] = [];
  if (r.finished_at) {
    const { data } = await supabase
      .from("trivia_run_questions")
      .select("pos, body, options, correct_pos, chosen, correct, points, bonus, streak_bonus, elapsed_ms, explanation")
      .eq("run_id", runId)
      .order("pos", { ascending: true });
    answers = ((data ?? []) as AnswerRow[]).map((a) => ({
      pos: a.pos,
      body: a.body,
      options: a.options,
      correctPos: a.correct_pos,
      chosen: a.chosen,
      correct: a.correct ?? false,
      points: a.points ?? 0,
      bonus: a.bonus ?? 0,
      streakBonus: a.streak_bonus ?? 0,
      elapsedMs: a.elapsed_ms ?? 0,
      explanation: a.explanation,
    }));
  }

  return {
    id: r.id,
    score: r.score,
    correctCount: r.correct_count,
    startedAt: r.started_at,
    finishedAt: r.finished_at,
    answers,
  };
}

// La partida en curso de la última hora (la que "Jugar" retoma), o null.
export async function getActiveRun(): Promise<{ id: string; pos: number } | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("trivia_runs")
    .select("id, pos")
    .is("finished_at", null)
    .gte("started_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data ? { id: (data as { id: string }).id, pos: (data as { pos: number }).pos } : null;
}

// Cuántas partidas empezó la persona hoy (día argentino) y cuántas le quedan. null sin sesión.
export async function getRunsToday(): Promise<{ used: number; left: number } | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { count } = await supabase
    .from("trivia_runs")
    .select("id", { count: "exact", head: true })
    .gte("started_at", todayStartInstant());
  const used = count ?? 0;

  return { used, left: Math.max(0, DAILY_RUNS - used) };
}

// Qué modos se pueden jugar: la mezcla y los juegos con al menos 10 preguntas publicadas.
export async function getAvailability(): Promise<Availability> {
  const supabase = createPublicClient();
  const { data } = await supabase.rpc("trivia_available");
  const rows = (data ?? []) as { game_id: string | null; slug: string | null; title: string | null; questions: number }[];

  const mix = rows.find((row) => row.game_id === null);
  return {
    mix: Boolean(mix),
    mixQuestions: mix?.questions ?? 0,
    games: rows.flatMap((row) =>
      row.game_id && row.slug && row.title
        ? [{ id: row.game_id, slug: row.slug, title: row.title, questions: row.questions }]
        : [],
    ),
  };
}

function person(row: PersonRow) {
  return {
    place: Number(row.place),
    userId: row.user_id,
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    score: row.score,
  };
}

// Ranking de la semana (por defecto la actual): la mejor partida de cada persona. Es público.
export async function listWeeklyRanking(week?: string): Promise<WeeklyRankingRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase.rpc("trivia_ranking_weekly", week ? { p_week: week } : {});
  return ((data ?? []) as (PersonRow & { correct_count: number })[]).map((row) => ({
    ...person(row),
    correctCount: row.correct_count,
  }));
}

// Ranking histórico: la suma de todas las partidas terminadas. Es público.
export async function listTotalRanking(): Promise<TotalRankingRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase.rpc("trivia_ranking_total");
  return ((data ?? []) as (PersonRow & { games: number })[]).map((row) => ({ ...person(row), games: row.games }));
}
