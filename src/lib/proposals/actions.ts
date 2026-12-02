"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { readCover, uploadCover } from "@/lib/games/cover-upload";
import { slugify } from "@/lib/games/slug";
import { proposalInputSchema, type ProposalInput } from "./schema";
import type { ProposalResult } from "./types";

type FieldErrors = Record<string, string[]>;

const NEED_LOGIN: ProposalResult = {
  ok: false,
  errors: { form: ["Tenés que iniciar sesión para proponer un juego."] },
};
const DUPLICATE: ProposalResult = { ok: false, errors: { title: ["Ese juego ya está en el sitio."] } };
const SAVE_FAILED: ProposalResult = {
  ok: false,
  errors: { form: ["No se pudo guardar la propuesta. Intentá de nuevo."] },
};

function readList(formData: FormData, name: string): string[] {
  return formData
    .getAll(name)
    .flatMap((v) => String(v).split(","))
    .map((v) => v.trim())
    .filter(Boolean);
}

function readText(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v : "";
}

function parseProposal(formData: FormData) {
  return proposalInputSchema.safeParse({
    title: readText(formData, "title"),
    studio: readText(formData, "studio"),
    release_year: readText(formData, "release_year"),
    platforms: readList(formData, "platforms"),
    genres: readList(formData, "genres"),
    rights_confirmed: formData.get("rights_confirmed") ? true : false,
  });
}

// Solo los campos de la ficha (rights_confirmed es una casilla del formulario, no una columna).
function fieldsOf(d: ProposalInput) {
  return {
    title: d.title,
    studio: d.studio,
    release_year: d.release_year,
    platforms: d.platforms,
    genres: d.genres,
  };
}

function refresh() {
  revalidatePath("/aportes");
  revalidatePath("/admin/propuestas");
}

export async function proposeGame(formData: FormData): Promise<ProposalResult> {
  const user = await getCurrentUser();
  if (!user) return NEED_LOGIN;

  const parsed = parseProposal(formData);
  const cover = readCover(formData);
  const errors: FieldErrors = parsed.success ? {} : (z.flattenError(parsed.error).fieldErrors as FieldErrors);
  if (cover && "error" in cover) errors.cover = [cover.error];
  if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };

  const supabase = await createClient();

  // Si el título da un slug que ya existe, es el mismo juego: no se duplica.
  const slug = slugify(parsed.data.title) || "juego";
  const { data: taken } = await supabase.from("games").select("slug").eq("slug", slug).maybeSingle();
  if (taken) return DUPLICATE;

  let coverPath: string | null = null;
  if (cover instanceof File) {
    const uploaded = await uploadCover(supabase, cover, `users/${user.id}`);
    if ("error" in uploaded) return { ok: false, errors: { cover: [uploaded.error] } };
    coverPath = uploaded.path;
  }

  const fields = fieldsOf(parsed.data);
  const { error } = await supabase.from("games").insert({
    ...fields,
    slug,
    cover_path: coverPath,
    from_community: true,
    status: "pending",
    proposed_by: user.id,
    proposed_at: new Date().toISOString(),
    rating: null,
    review_body: null,
  });
  if (error) {
    if (coverPath) await supabase.storage.from("covers").remove([coverPath]);
    // 23505: otra propuesta (que él no puede ver) ya usa ese slug.
    return (error as { code?: string }).code === "23505" ? DUPLICATE : SAVE_FAILED;
  }

  refresh();
  return { ok: true, slug };
}

// Corregir una propuesta propia (pendiente o rechazada). Vuelve a pendiente para que la revisen otra vez.
export async function updateProposal(id: string, formData: FormData): Promise<ProposalResult> {
  const user = await getCurrentUser();
  if (!user) return NEED_LOGIN;

  const parsed = parseProposal(formData);
  const cover = readCover(formData);
  const errors: FieldErrors = parsed.success ? {} : (z.flattenError(parsed.error).fieldErrors as FieldErrors);
  if (cover && "error" in cover) errors.cover = [cover.error];
  if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };

  const supabase = await createClient();

  const { data: current } = await supabase
    .from("games")
    .select("slug, status, proposed_by, cover_path")
    .eq("id", id)
    .maybeSingle();
  if (!current || current.proposed_by !== user.id) {
    return { ok: false, errors: { form: ["No encontramos esa propuesta."] } };
  }
  if (current.status === "published") {
    return { ok: false, errors: { form: ["Esta propuesta ya no se puede editar."] } };
  }

  const fields = fieldsOf(parsed.data);
  const changes: Record<string, unknown> = {
    ...fields,
    status: "pending",
    rejection_reason: null,
    reviewed_by: null,
    reviewed_at: null,
  };
  let newCoverPath: string | null = null;
  if (cover instanceof File) {
    const uploaded = await uploadCover(supabase, cover, `users/${user.id}`);
    if ("error" in uploaded) return { ok: false, errors: { cover: [uploaded.error] } };
    newCoverPath = uploaded.path;
    changes.cover_path = newCoverPath;
  }

  const { error } = await supabase.from("games").update(changes).eq("id", id);
  if (error) {
    if (newCoverPath) await supabase.storage.from("covers").remove([newCoverPath]);
    return SAVE_FAILED;
  }

  if (newCoverPath && current.cover_path) {
    await supabase.storage.from("covers").remove([current.cover_path]);
  }

  refresh();
  return { ok: true, slug: current.slug };
}
