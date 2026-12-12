import { z } from "zod";

// Mismos límites que los checks de la tabla public.trivia_questions.
const option = z.string().trim().min(1).max(120);

export const questionInputSchema = z
  .object({
    body: z.string().trim().min(5).max(300),
    options: z.tuple([option, option, option, option]),
    // Sin valor por defecto: si falta, es un error y no una respuesta A silenciosa.
    correct_index: z.string().regex(/^[0-3]$/).transform(Number),
    explanation: z
      .string()
      .trim()
      .max(400)
      .transform((value) => (value === "" ? null : value)),
    game_id: z.union([z.guid(), z.literal("")]).transform((value) => (value === "" ? null : value)),
    published: z.boolean(),
  })
  .refine((value) => new Set(value.options.map((o) => o.toLowerCase())).size === 4, {
    path: ["options"],
    message: "Las cuatro opciones tienen que ser distintas.",
  });

export type QuestionInput = z.infer<typeof questionInputSchema>;

// Errores por campo: la opción 3 queda como option_2, y así.
export function questionFieldErrors(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const [first, second] = issue.path;
    const key = first === "options" && typeof second === "number" ? `option_${second}` : String(first ?? "form");
    (result[key] ??= []).push(issue.message);
  }
  return result;
}

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

// Lee el formulario de una pregunta. El checkbox «Publicada» manda "on" solo si está tildado.
export function parseQuestion(formData: FormData) {
  return questionInputSchema.safeParse({
    body: text(formData, "body"),
    options: [0, 1, 2, 3].map((i) => text(formData, `option_${i}`)),
    correct_index: text(formData, "correct_index"),
    explanation: text(formData, "explanation"),
    game_id: text(formData, "game_id"),
    published: formData.get("published") === "on",
  });
}
