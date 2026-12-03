import { z } from "zod";
import { gameInputSchema } from "./schema";

// Como gameInputSchema, pero puntaje y reseña son opcionales: así el admin puede editar la ficha
// de un juego propuesto por la comunidad sin escribir una reseña. Vacío queda en null.
export const communityGameInputSchema = gameInputSchema.extend({
  rating: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.coerce.number().int().min(1).max(10).nullable(),
  ),
  review_body: z
    .string()
    .max(20000)
    .transform((v) => (v.trim() === "" ? null : v))
    .nullable(),
});
