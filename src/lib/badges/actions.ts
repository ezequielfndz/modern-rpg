"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { cosmeticsInputSchema } from "./schema";
import type { CosmeticsResult } from "./types";

// Los errores BD001 y BD002 los lanza el trigger de profiles (ver la migración de insignias).
const ERRORS: Record<string, string> = {
  BD001: "Esa insignia todavía no es tuya.",
  BD002: "Ese fondo todavía está bloqueado.",
};

export async function saveCosmetics(input: { featured_badge: string | null; background: string }): Promise<CosmeticsResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tenés que iniciar sesión." };

  const parsed = cosmeticsInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Esa combinación no es válida." };

  // Solo estos dos campos y solo el perfil propio; las reglas las exige un trigger.
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ featured_badge: parsed.data.featured_badge, background: parsed.data.background })
    .eq("id", user.id);

  if (error) {
    const code = (error as { code?: string }).code ?? "";
    return { ok: false, error: ERRORS[code] ?? "No se pudo guardar. Intentá de nuevo." };
  }

  revalidatePath("/perfil");
  revalidatePath("/u/[username]");
  return { ok: true };
}
