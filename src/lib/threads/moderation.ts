"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "./schema";
import type { ActionResult } from "./types";

const ERROR = "No se pudo actualizar. Puede que ya no exista.";

// Ocultar y cerrar son reversibles: no borran nada. Solo la administración puede (lo exige la base también).
async function setFlag(
  table: "threads" | "thread_replies",
  column: "hidden" | "closed",
  id: string,
  value: boolean,
): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success || typeof value !== "boolean") return { ok: false, error: ERROR };

  const supabase = await createClient();
  const { data, error } = await supabase.from(table).update({ [column]: value }).eq("id", id).select("id");
  if (error || !data || data.length === 0) return { ok: false, error: ERROR };

  revalidatePath("/admin/reportes");
  revalidatePath("/discusiones");
  revalidatePath("/sugerencias");
  revalidatePath(table === "threads" ? `/discusiones/${id}` : "/discusiones/[id]");
  if (table === "threads") revalidatePath("/juegos/[slug]");
  return { ok: true };
}

export async function setThreadHidden(id: string, hidden: boolean): Promise<ActionResult> {
  return setFlag("threads", "hidden", id, hidden);
}

export async function setThreadClosed(id: string, closed: boolean): Promise<ActionResult> {
  return setFlag("threads", "closed", id, closed);
}

export async function setReplyHidden(id: string, hidden: boolean): Promise<ActionResult> {
  return setFlag("thread_replies", "hidden", id, hidden);
}
