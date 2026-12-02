import { z } from "zod";
import { gameInputSchema } from "@/lib/games/schema";

// Lo que puede completar la comunidad: la ficha del juego, sin nota ni reseña (eso es del editor).
export const proposalInputSchema = gameInputSchema
  .pick({ title: true, studio: true, release_year: true, platforms: true, genres: true })
  .extend({
    rights_confirmed: z.literal(true, {
      error: "Tenés que confirmar que la portada cumple las reglas.",
    }),
  });

export type ProposalInput = z.infer<typeof proposalInputSchema>;
