"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { reviewInputSchema } from "./schema";

type FieldErrors = Record<string, string[]>;

export async function saveReview(
  gameId: string,
  formData: FormData,
): Promise<{ ok: true } | { ok: false; errors: FieldErrors }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, errors: { form: ["Iniciá sesión para escribir una reseña."] } };

  const rating = formData.get("rating");
  const body = formData.get("body");
  const parsed = reviewInputSchema.safeParse({
    rating: typeof rating === "string" ? rating : null,
    body: typeof body === "string" ? body : "",
  });
  if (!parsed.success) {
    return { ok: false, errors: z.flattenError(parsed.error).fieldErrors as FieldErrors };
  }

  const supabase = await createClient();

  // Una reseña por persona y juego: si ya existe se edita, si no se crea.
  const { data: existing } = await supabase
    .from("reviews")
    .select("id")
    .eq("game_id", gameId)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = existing
    ? await supabase.from("reviews").update(parsed.data).eq("id", existing.id)
    : await supabase.from("reviews").insert({ ...parsed.data, game_id: gameId, user_id: user.id });

  if (error) {
    const duplicate = (error as { code?: string }).code === "23505";
    return {
      ok: false,
      errors: {
        form: [
          duplicate
            ? "Ya tenés una reseña de este juego. Recargá la página para editarla."
            : "No se pudo guardar la reseña. Intentá de nuevo.",
        ],
      },
    };
  }

  return { ok: true };
}

// La puede borrar su autor o el admin. La base de datos lo vuelve a exigir (RLS).
export async function deleteReview(
  reviewId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Iniciá sesión para borrar reseñas." };

  const supabase = await createClient();
  const { data: review } = await supabase
    .from("reviews")
    .select("user_id")
    .eq("id", reviewId)
    .maybeSingle();

  if (!review) return { ok: false, error: "La reseña no existe." };
  if (review.user_id !== user.id && user.role !== "admin") {
    return { ok: false, error: "No tenés permiso para borrar esta reseña." };
  }

  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
  if (error) return { ok: false, error: "No se pudo borrar la reseña." };

  return { ok: true };
}
