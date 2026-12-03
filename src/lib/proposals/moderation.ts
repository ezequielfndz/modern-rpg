"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type ModerationResult = { ok: true } | { ok: false; error: string };

const NOT_PENDING: ModerationResult = { ok: false, error: "Esa propuesta ya no está pendiente." };

function refresh() {
  revalidatePath("/juegos");
  revalidatePath("/aportes");
  revalidatePath("/admin/propuestas");
}

// Pasa una propuesta pendiente de la comunidad al estado indicado y registra quién y cuándo.
// Si otro admin ya la resolvió, no encuentra ninguna fila y avisa.
async function resolve(
  id: string,
  adminId: string,
  changes: { status: "published" | "rejected"; rejection_reason: string | null },
  failure: string,
): Promise<ModerationResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .update({ ...changes, reviewed_by: adminId, reviewed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending")
    .eq("from_community", true)
    .select("id");

  if (error) return { ok: false, error: failure };
  if (!data || data.length === 0) return NOT_PENDING;

  refresh();
  return { ok: true };
}

export async function approveProposal(id: string): Promise<ModerationResult> {
  const admin = await requireAdmin();
  return resolve(id, admin.id, { status: "published", rejection_reason: null }, "No se pudo aprobar la propuesta.");
}

export async function rejectProposal(id: string, reason: string): Promise<ModerationResult> {
  const admin = await requireAdmin();

  const text = reason.trim();
  if (text.length < 5 || text.length > 500) {
    return { ok: false, error: "Escribí el motivo del rechazo (entre 5 y 500 caracteres)." };
  }

  return resolve(id, admin.id, { status: "rejected", rejection_reason: text }, "No se pudo rechazar la propuesta.");
}
