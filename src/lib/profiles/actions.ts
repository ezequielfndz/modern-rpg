"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { isCategoryId } from "./categories";
import { profileInputSchema } from "./schema";
import type { SaveProfileResult } from "./types";

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function errorCode(error: unknown): string | undefined {
  return (error as { code?: string }).code;
}

// Edita el perfil de quien tiene la sesión. La base de datos lo vuelve a exigir (RLS y
// permisos por columna): nunca se puede tocar el perfil de otra persona ni el rol.
export async function saveProfile(formData: FormData): Promise<SaveProfileResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, errors: { form: ["Iniciá sesión para editar tu perfil."] } };

  const parsed = profileInputSchema.safeParse({
    display_name: readText(formData, "display_name"),
    username: readText(formData, "username"),
    bio: readText(formData, "bio"),
    favorite_characters: formData.getAll("favorite_characters").map(String),
  });
  if (!parsed.success) {
    return {
      ok: false,
      errors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);

  if (error) {
    return {
      ok: false,
      errors:
        errorCode(error) === "23505"
          ? { username: ["Ese usuario ya está en uso."] }
          : { form: ["No se pudo guardar el perfil. Intentá de nuevo."] },
    };
  }

  revalidatePath("/perfil");
  revalidatePath(`/u/${parsed.data.username}`);
  return { ok: true, username: parsed.data.username };
}

// Pone, cambia o quita (con gameId = null) el juego favorito de una categoría.
// Es "buscar y luego editar o crear" (no upsert) porque los permisos por columna solo
// dejan cambiar game_id al editar.
export async function setFavorite(
  category: string,
  gameId: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Iniciá sesión para elegir favoritos." };
  if (!isCategoryId(category)) return { ok: false, error: "Esa categoría no existe." };
  if (gameId !== null && !z.guid().safeParse(gameId).success) {
    return { ok: false, error: "Ese juego no existe." };
  }

  const supabase = await createClient();

  if (gameId === null) {
    const { error } = await supabase
      .from("favorite_games")
      .delete()
      .eq("user_id", user.id)
      .eq("category", category);
    if (error) return { ok: false, error: "No se pudo quitar el favorito." };
  } else {
    const { data: existing } = await supabase
      .from("favorite_games")
      .select("category")
      .eq("user_id", user.id)
      .eq("category", category)
      .maybeSingle();

    const { error } = existing
      ? await supabase
          .from("favorite_games")
          .update({ game_id: gameId })
          .eq("user_id", user.id)
          .eq("category", category)
      : await supabase
          .from("favorite_games")
          .insert({ user_id: user.id, category, game_id: gameId });

    if (error) {
      return {
        ok: false,
        error:
          errorCode(error) === "23503"
            ? "Ese juego no existe."
            : "No se pudo guardar el favorito. Intentá de nuevo.",
      };
    }
  }

  revalidatePath("/perfil");
  return { ok: true };
}
