"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { ReportResult } from "./types";

async function close(id: string, status: "resolved" | "dismissed"): Promise<ReportResult> {
  const admin = await requireAdmin();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reports")
    .update({ status, resolved_by: admin.id, resolved_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "open")
    .select("id");

  if (error) return { ok: false, error: "No se pudo actualizar el reporte." };
  if (!data || data.length === 0) return { ok: false, error: "Ese reporte ya fue resuelto." };

  revalidatePath("/admin/reportes");
  return { ok: true };
}

export async function resolveReport(id: string): Promise<ReportResult> {
  return close(id, "resolved");
}

export async function dismissReport(id: string): Promise<ReportResult> {
  return close(id, "dismissed");
}
