"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { parseQuestion, questionFieldErrors, type QuestionInput } from "./admin-schema";
import type { SaveResult } from "./admin";

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAVE_ERROR = "No se pudo guardar la pregunta. Intentá de nuevo.";

function refresh() {
  revalidatePath("/admin/trivia");
  revalidatePath("/trivia");
}

function toRow(data: QuestionInput) {
  return {
    body: data.body,
    options: data.options,
    correct_index: data.correct_index,
    explanation: data.explanation,
    game_id: data.game_id,
    published: data.published,
  };
}

export async function createQuestion(formData: FormData): Promise<SaveResult> {
  await requireAdmin();

  const parsed = parseQuestion(formData);
  if (!parsed.success) return { ok: false, errors: questionFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.from("trivia_questions").insert(toRow(parsed.data));
  if (error) return { ok: false, errors: { form: [SAVE_ERROR] } };

  refresh();
  return { ok: true };
}

export async function updateQuestion(id: string, formData: FormData): Promise<SaveResult> {
  await requireAdmin();
  if (!GUID.test(id)) return { ok: false, errors: { form: ["La pregunta no existe."] } };

  const parsed = parseQuestion(formData);
  if (!parsed.success) return { ok: false, errors: questionFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.from("trivia_questions").update(toRow(parsed.data)).eq("id", id).select("id");
  if (error) return { ok: false, errors: { form: [SAVE_ERROR] } };
  if (!data || data.length === 0) return { ok: false, errors: { form: ["La pregunta no existe."] } };

  refresh();
  return { ok: true };
}

// Borrar una pregunta no rompe las partidas ya jugadas: guardan su propia copia.
export async function deleteQuestion(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  if (!GUID.test(id)) return { ok: false, error: "La pregunta no existe." };

  const supabase = await createClient();
  const { error } = await supabase.from("trivia_questions").delete().eq("id", id);
  if (error) return { ok: false, error: "No se pudo borrar la pregunta." };

  refresh();
  return { ok: true };
}
