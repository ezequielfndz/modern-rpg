"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { voteInputSchema } from "./schema";
import type { VoteResult } from "./types";

// Los errores RV001 a RV003 los lanza el trigger de review_votes (ver la migración de votos).
const ERRORS: Record<string, string> = {
  "23505": "Ya votaste esta semana.",
  RV001: "No podés votar tu propia reseña.",
  RV002: "Esa reseña ya no compite: solo se votan las de esta semana.",
  RV003: "Esa reseña no compite.",
};

// El voto es definitivo: no hay forma de cambiarlo ni de quitarlo.
export async function castVote(reviewId: string): Promise<VoteResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tenés que iniciar sesión para votar." };

  const parsed = voteInputSchema.safeParse({ review_id: reviewId });
  if (!parsed.success) return { ok: false, error: "Esa reseña no existe." };

  // voter_id y la semana los completa la base; las reglas las exige un trigger.
  const supabase = await createClient();
  const { error } = await supabase.from("review_votes").insert({ review_id: parsed.data.review_id });

  if (error) {
    const code = (error as { code?: string }).code ?? "";
    return { ok: false, error: ERRORS[code] ?? "No se pudo registrar el voto. Intentá de nuevo." };
  }

  revalidatePath("/semana");
  revalidatePath("/");
  return { ok: true };
}
