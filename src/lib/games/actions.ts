"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { communityGameInputSchema } from "./community-schema";
import { gameInputSchema } from "./schema";
import { slugify, uniqueSlug } from "./slug";
import { z } from "zod";

type FieldErrors = Record<string, string[]>;
type SaveResult = { ok: true; slug: string } | { ok: false; errors: FieldErrors };

const MAX_COVER_BYTES = 5 * 1024 * 1024;
const COVER_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// "PC, PS5" o varios campos con el mismo nombre -> ["PC", "PS5"]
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

type GameFields = z.infer<typeof communityGameInputSchema>;

// allowCommunity: al editar, el formulario marca los juegos propuestos por la comunidad (from_community=1)
// y para esos puntaje y reseña son opcionales. La base lo vuelve a comprobar (games_editor_fields_required).
function parseGame(formData: FormData, allowCommunity = false) {
  const community = allowCommunity && formData.get("from_community") === "1";
  const schema = community ? communityGameInputSchema : gameInputSchema;
  return schema.safeParse({
    title: readText(formData, "title"),
    studio: readText(formData, "studio"),
    release_year: readText(formData, "release_year"),
    platforms: readList(formData, "platforms"),
    genres: readList(formData, "genres"),
    review_body: readText(formData, "review_body"),
    rating: readText(formData, "rating"),
  }) as z.ZodSafeParseResult<GameFields>;
}

// Devuelve la portada elegida (o null si no se eligió ninguna) o un mensaje de error.
function readCover(formData: FormData): File | null | { error: string } {
  const file = formData.get("cover");
  if (!(file instanceof File) || file.size === 0) return null;
  if (!(file.type in COVER_TYPES)) return { error: "La portada debe ser JPG, PNG o WebP." };
  if (file.size > MAX_COVER_BYTES) return { error: "La portada no puede pesar más de 5 MB." };
  return file;
}

async function uploadCover(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File,
): Promise<{ path: string } | { error: string }> {
  const path = `${crypto.randomUUID()}.${COVER_TYPES[file.type]}`;
  const { error } = await supabase.storage
    .from("covers")
    .upload(path, file, { contentType: file.type });
  return error ? { error: "No se pudo subir la portada." } : { path };
}

function refresh() {
  revalidatePath("/juegos");
  revalidatePath("/admin/juegos");
}

export async function createGame(formData: FormData): Promise<SaveResult> {
  await requireAdmin();

  const parsed = parseGame(formData);
  const cover = readCover(formData);
  const errors: FieldErrors = parsed.success ? {} : (z.flattenError(parsed.error).fieldErrors as FieldErrors);
  if (cover && "error" in cover) errors.cover = [cover.error];
  if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };

  const supabase = await createClient();

  const base = slugify(parsed.data.title) || "juego";
  const { data: rows } = await supabase.from("games").select("slug").like("slug", `${base}%`);
  const slug = uniqueSlug(parsed.data.title, (rows ?? []).map((r: { slug: string }) => r.slug));

  let coverPath: string | null = null;
  if (cover instanceof File) {
    const uploaded = await uploadCover(supabase, cover);
    if ("error" in uploaded) return { ok: false, errors: { cover: [uploaded.error] } };
    coverPath = uploaded.path;
  }

  const { error } = await supabase
    .from("games")
    .insert({ ...parsed.data, slug, cover_path: coverPath });
  if (error) {
    if (coverPath) await supabase.storage.from("covers").remove([coverPath]);
    return { ok: false, errors: { form: ["No se pudo guardar el juego. Intentá de nuevo."] } };
  }

  refresh();
  return { ok: true, slug };
}

// El slug no cambia al editar, para no romper enlaces ya compartidos.
export async function updateGame(id: string, formData: FormData): Promise<SaveResult> {
  await requireAdmin();

  const parsed = parseGame(formData, true);
  const cover = readCover(formData);
  const errors: FieldErrors = parsed.success ? {} : (z.flattenError(parsed.error).fieldErrors as FieldErrors);
  if (cover && "error" in cover) errors.cover = [cover.error];
  if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };

  const supabase = await createClient();

  const { data: current } = await supabase
    .from("games")
    .select("slug, cover_path")
    .eq("id", id)
    .maybeSingle();

  const changes: Record<string, unknown> = { ...parsed.data };
  let newCoverPath: string | null = null;
  if (cover instanceof File) {
    const uploaded = await uploadCover(supabase, cover);
    if ("error" in uploaded) return { ok: false, errors: { cover: [uploaded.error] } };
    newCoverPath = uploaded.path;
    changes.cover_path = newCoverPath;
  }

  const { error } = await supabase.from("games").update(changes).eq("id", id);
  if (error) {
    if (newCoverPath) await supabase.storage.from("covers").remove([newCoverPath]);
    return { ok: false, errors: { form: ["No se pudo guardar el juego. Intentá de nuevo."] } };
  }

  if (newCoverPath && current?.cover_path) {
    await supabase.storage.from("covers").remove([current.cover_path]);
  }

  refresh();
  return { ok: true, slug: current?.slug ?? "" };
}

export async function deleteGame(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  const supabase = await createClient();

  const { data: current } = await supabase
    .from("games")
    .select("cover_path")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("games").delete().eq("id", id);
  if (error) return { ok: false, error: "No se pudo borrar el juego." };

  if (current?.cover_path) await supabase.storage.from("covers").remove([current.cover_path]);

  refresh();
  return { ok: true };
}
