import { z } from "zod";

// Mismos límites que los checks de la tabla public.games.
const list = z.array(z.string().trim().min(1).max(60)).min(1).max(20);

export const gameInputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  studio: z.string().trim().min(1).max(120),
  release_year: z.coerce.number().int().min(1980).max(2100),
  platforms: list,
  genres: list,
  review_body: z.string().max(20000),
  rating: z.coerce.number().int().min(1).max(10),
});

export type GameInput = z.infer<typeof gameInputSchema>;
