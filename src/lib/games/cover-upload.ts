// Vercel corta los pedidos de más de 4,5 MB antes de que lleguen al código: 4 MB deja margen para el resto del formulario.
export const MAX_COVER_BYTES = 4 * 1024 * 1024;

export const COVER_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Lo mínimo que necesitamos de Supabase Storage (sirve para el cliente real y para los tests).
type StorageClient = {
  storage: {
    from: (bucket: string) => {
      upload: (
        path: string,
        file: File,
        options: { contentType: string },
      ) => PromiseLike<{ error: unknown }>;
    };
  };
};

// Mensaje si la imagen no sirve como portada, o null si está bien. Lo usan el navegador (al elegirla) y el servidor.
export function coverProblem(file: { size: number; type: string }): string | null {
  if (!(file.type in COVER_TYPES)) return "La portada debe ser JPG, PNG o WebP.";
  if (file.size > MAX_COVER_BYTES) return "La portada no puede pesar más de 4 MB.";
  return null;
}

// Devuelve la portada elegida (o null si no se eligió ninguna) o un mensaje de error.
export function readCover(formData: FormData): File | null | { error: string } {
  const file = formData.get("cover");
  if (!(file instanceof File) || file.size === 0) return null;
  const problem = coverProblem(file);
  return problem ? { error: problem } : file;
}

// folder: carpeta dentro del bucket (los usuarios solo pueden escribir en `users/<su id>`).
export async function uploadCover(
  supabase: StorageClient,
  file: File,
  folder?: string,
): Promise<{ path: string } | { error: string }> {
  const name = `${crypto.randomUUID()}.${COVER_TYPES[file.type]}`;
  const path = folder ? `${folder}/${name}` : name;
  const { error } = await supabase.storage.from("covers").upload(path, file, { contentType: file.type });
  return error ? { error: "No se pudo subir la portada." } : { path };
}
