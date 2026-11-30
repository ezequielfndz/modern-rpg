// URL pública de una portada guardada en el bucket "covers" de Supabase Storage.
export function coverUrl(
  path: string | null,
  base: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL,
): string | null {
  if (!path || !base) return null;
  return `${base}/storage/v1/object/public/covers/${path}`;
}
