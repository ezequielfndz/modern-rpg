"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { reportInputSchema } from "./schema";
import type { ReportResult } from "./types";

export async function reportContent(input: unknown): Promise<ReportResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Tenés que iniciar sesión para reportar." };

  const parsed = reportInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Revisá el motivo y el detalle (hasta 500 caracteres)." };
  }

  // reporter_id lo completa la base con la sesión; la política exige que sea la propia.
  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert(parsed.data);

  if (error) {
    const code = (error as { code?: string }).code;
    if (code === "23505") return { ok: false, error: "Ya lo reportaste." };
    if (code === "23503") return { ok: false, error: "Ese contenido ya no existe." };
    return { ok: false, error: "No se pudo enviar el reporte. Intentá de nuevo." };
  }

  revalidatePath("/admin/reportes");
  return { ok: true };
}
