import { z } from "zod";

// Reglas de los formularios de email. Las usan las pantallas de registro, ingreso y recuperación,
// y los mensajes ya salen en español.

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Ingresá un email válido."));

// Supabase corta las contraseñas a 72 caracteres (límite de bcrypt).
const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(72, "La contraseña puede tener hasta 72 caracteres.")
  .refine((value) => value.trim().length > 0, "La contraseña no puede ser solo espacios.");

// Nombre opcional: vacío o en blanco queda como "sin nombre".
const nameSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || (value.length >= 2 && value.length <= 40), "El nombre debe tener entre 2 y 40 caracteres.")
  .transform((value) => (value === "" ? undefined : value))
  .optional();

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  acceptTerms: z.literal(true, { error: "Tenés que aceptar los términos para registrarte." }),
});

// Al ingresar no se exige el largo mínimo: solo que haya algo escrito.
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Ingresá tu contraseña."),
});

export const recoverSchema = z.object({ email: emailSchema });

export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((data) => data.password === data.confirm, {
    message: "Las contraseñas no coinciden.",
    path: ["confirm"],
  });

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;

// Primer mensaje de cada campo, para mostrarlo junto al campo.
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !(key in result)) result[key] = issue.message;
  }
  return result;
}
