import { z } from "zod";

// Mismos límites que los checks de la tabla public.profiles.

// Usuarios que nadie puede elegir (los mismos que public.reserved_usernames()).
export const RESERVED_USERNAMES = [
  "admin",
  "administrador",
  "moderador",
  "soporte",
  "editor",
  "modern_rpg",
  "modernrpg",
] as const;

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function isValidUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value) && !RESERVED_USERNAMES.some((reserved) => reserved === value);
}

// Recorta, descarta vacíos y repetidos (sin distinguir mayúsculas), conservando el primero.
function cleanCharacters(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const name = raw.trim();
    const key = name.toLowerCase();
    if (name === "" || seen.has(key)) continue;
    seen.add(key);
    result.push(name);
  }
  return result;
}

export const profileInputSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(40, "El nombre puede tener hasta 40 caracteres."),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(USERNAME_PATTERN, "Usá de 3 a 20 letras minúsculas, números o guion bajo.")
    .refine(
      (value) => !RESERVED_USERNAMES.some((reserved) => reserved === value),
      "Ese usuario no está disponible.",
    ),
  bio: z
    .string()
    .trim()
    .max(280, "La descripción puede tener hasta 280 caracteres.")
    .transform((value) => (value === "" ? null : value)),
  favorite_characters: z
    .array(z.string())
    .transform(cleanCharacters)
    .pipe(
      z
        .array(z.string().max(40, "Cada personaje puede tener hasta 40 caracteres."))
        .max(3, "Podés elegir hasta 3 personajes."),
    ),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;
