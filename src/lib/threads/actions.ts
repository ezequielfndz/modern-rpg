"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { idSchema, replyInputSchema, threadInputSchema, type ReplyInput, type ThreadInput } from "./schema";
import { STATUSES, type ActionResult, type SuggestionStatus, type ThreadResult } from "./types";

const LOGIN = "Tenés que iniciar sesión para participar.";
const PUBLISH_ERROR = "No se pudo publicar. Intentá de nuevo.";
const DELETE_ERROR = "No se pudo borrar. Puede que ya no exista.";
const STATUS_ERROR = "No se pudo cambiar el estado.";

// Errores que lanzan los triggers de la base (ver la migración de hilos).
const THREAD_ERRORS: Record<string, string> = {
  TH001: "Llegaste al límite de 3 hilos por día. Probá de nuevo mañana.",
  TH004: "Ese juego no está disponible.",
  "23514": "Revisá el título y el texto.",
};
const REPLY_ERRORS: Record<string, string> = {
  TH002: "Llegaste al límite de 20 respuestas por día. Probá de nuevo mañana.",
  TH003: "Este hilo ya no admite respuestas.",
  "23514": "Revisá el texto de la respuesta.",
};

const codeOf = (error: unknown): string => (error as { code?: string } | null)?.code ?? "";

export async function createThread(input: ThreadInput): Promise<ThreadResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: LOGIN };

  const parsed = threadInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisá el título y el texto." };
  const data = parsed.data;

  // Solo los campos que la base deja mandar; el autor, el estado y los límites los pone la base.
  const supabase = await createClient();
  const { data: created, error } = await supabase
    .from("threads")
    .insert({
      kind: data.kind,
      category: data.kind === "discusion" ? data.category : null,
      game_id: data.kind === "discusion" ? (data.game_id ?? null) : null,
      title: data.title,
      body: data.body,
      spoiler: data.spoiler,
    })
    .select("id")
    .single();

  if (error || !created) return { ok: false, error: THREAD_ERRORS[codeOf(error)] ?? PUBLISH_ERROR };

  revalidatePath(data.kind === "discusion" ? "/discusiones" : "/sugerencias");
  if (data.kind === "discusion" && data.game_id) revalidatePath("/juegos/[slug]");
  return { ok: true, id: (created as { id: string }).id };
}

export async function createReply(input: ReplyInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: LOGIN };

  const parsed = replyInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisá el texto de la respuesta." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("thread_replies")
    .insert({ thread_id: parsed.data.thread_id, body: parsed.data.body, spoiler: parsed.data.spoiler });

  if (error) return { ok: false, error: REPLY_ERRORS[codeOf(error)] ?? PUBLISH_ERROR };

  revalidatePath(`/discusiones/${parsed.data.thread_id}`);
  revalidatePath("/discusiones");
  revalidatePath("/sugerencias");
  return { ok: true };
}

// Borra un hilo propio (o cualquiera, si es admin: lo decide la base). Sin filas borradas es un error.
export async function deleteThread(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: LOGIN };
  if (!idSchema.safeParse(id).success) return { ok: false, error: DELETE_ERROR };

  const supabase = await createClient();
  const { data, error } = await supabase.from("threads").delete().eq("id", id).select("id");
  if (error || !data || data.length === 0) return { ok: false, error: DELETE_ERROR };

  revalidatePath("/discusiones");
  revalidatePath("/sugerencias");
  revalidatePath("/juegos/[slug]");
  return { ok: true };
}

export async function deleteReply(id: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: LOGIN };
  if (!idSchema.safeParse(id).success) return { ok: false, error: DELETE_ERROR };

  const supabase = await createClient();
  const { data, error } = await supabase.from("thread_replies").delete().eq("id", id).select("id");
  if (error || !data || data.length === 0) return { ok: false, error: DELETE_ERROR };

  revalidatePath("/discusiones/[id]");
  return { ok: true };
}

// Cambia el estado de una sugerencia. Solo la administración (la base también lo exige por RLS).
export async function setSuggestionStatus(id: string, status: SuggestionStatus): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: LOGIN };
  if (user.role !== "admin") return { ok: false, error: "Solo la administración puede cambiar el estado." };
  if (!idSchema.safeParse(id).success || !STATUSES.some((s) => s.id === status)) return { ok: false, error: STATUS_ERROR };

  // Filtra por tipo: un hilo de discusión no tiene estado (lo impide también la base).
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("threads")
    .update({ status })
    .eq("id", id)
    .eq("kind", "sugerencia")
    .select("id");
  if (error || !data || data.length === 0) return { ok: false, error: STATUS_ERROR };

  revalidatePath("/sugerencias");
  revalidatePath(`/discusiones/${id}`);
  return { ok: true };
}
