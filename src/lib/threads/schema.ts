import { z } from "zod";

const title = z.string().trim().min(3).max(120);
const body = z.string().trim().min(10).max(5000);

// Una discusión lleva categoría (y, opcional, juego); una sugerencia no lleva ninguna de las dos
// (si llegan, se descartan). El estado de las sugerencias lo pone la base.
export const threadInputSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("discusion"),
    category: z.enum(["general", "pregunta", "guia"]),
    game_id: z.guid().nullish(),
    title,
    body,
    spoiler: z.boolean().default(false),
  }),
  z.object({
    kind: z.literal("sugerencia"),
    title,
    body,
    spoiler: z.boolean().default(false),
  }),
]);

export const replyInputSchema = z.object({
  thread_id: z.guid(),
  body: z.string().trim().min(1).max(3000),
  spoiler: z.boolean().default(false),
});

export const idSchema = z.guid();

export type ThreadInput = z.input<typeof threadInputSchema>;
export type ReplyInput = z.input<typeof replyInputSchema>;
