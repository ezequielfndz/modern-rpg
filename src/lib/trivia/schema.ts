import { z } from "zod";

export const startInputSchema = z.object({ game_id: z.guid().nullable() });
export const answerInputSchema = z.object({ run_id: z.guid(), chosen: z.number().int().min(0).max(3) });
export const runIdSchema = z.guid();
