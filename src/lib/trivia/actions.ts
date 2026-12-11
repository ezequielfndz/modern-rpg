"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { GENERIC_ERROR, triviaErrorCode, triviaErrorMessage } from "./errors";
import { answerInputSchema, startInputSchema } from "./schema";
import type { AnswerOutcome, StartResult } from "./types";

const SIGN_IN = "Tenés que iniciar sesión para jugar.";

type AnswerRow = {
  correct: boolean;
  correct_option: number;
  points: number;
  bonus: number;
  streak_bonus: number;
  explanation: string | null;
  elapsed_ms: number;
  timed_out: boolean;
  finished: boolean;
  score: number;
};

// Empieza una partida (de un juego o mezclada) o retoma la que está en curso. Los topes los pone la base.
export async function startRun(gameId?: string | null): Promise<StartResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: SIGN_IN };

  const parsed = startInputSchema.safeParse({ game_id: gameId ?? null });
  if (!parsed.success) return { ok: false, error: "Ese juego no existe." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("trivia_start", { p_game: parsed.data.game_id });
  if (error) return { ok: false, error: triviaErrorMessage(error) };
  if (typeof data !== "string") return { ok: false, error: GENERIC_ERROR };

  return { ok: true, runId: data };
}

// Responde la pregunta en juego con el lugar de la opción elegida (0 a 3). El tiempo lo mide la base.
export async function answerQuestion(runId: string, chosen: number): Promise<AnswerOutcome> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: SIGN_IN };

  const parsed = answerInputSchema.safeParse({ run_id: runId, chosen });
  if (!parsed.success) return { ok: false, error: "Elegí una de las cuatro opciones." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("trivia_answer", {
    p_run: parsed.data.run_id,
    p_chosen: parsed.data.chosen,
  });
  if (error) {
    return {
      ok: false,
      error: triviaErrorMessage(error),
      ...(triviaErrorCode(error) === "TR005" ? { finished: true } : {}),
    };
  }

  const row = (Array.isArray(data) ? data[0] : data) as AnswerRow | undefined;
  if (!row) return { ok: false, error: GENERIC_ERROR };

  if (row.finished) revalidatePath("/trivia");

  return {
    ok: true,
    correct: row.correct,
    correctOption: row.correct_option,
    points: row.points,
    bonus: row.bonus,
    streakBonus: row.streak_bonus,
    explanation: row.explanation,
    elapsedMs: row.elapsed_ms,
    timedOut: row.timed_out,
    finished: row.finished,
    score: row.score,
  };
}
