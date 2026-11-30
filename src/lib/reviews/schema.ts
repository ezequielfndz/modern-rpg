import { z } from "zod";

// Mismos límites que los checks de la tabla public.reviews.
// La puntuación es opcional: un campo vacío (o null) significa "sin puntuación".
export const reviewInputSchema = z.object({
  rating: z
    .union([z.null(), z.literal(""), z.coerce.number().int().min(1).max(10)])
    .transform((value) => (value === "" ? null : value)),
  body: z.string().trim().min(20).max(2000),
});

export type ReviewInput = z.infer<typeof reviewInputSchema>;
