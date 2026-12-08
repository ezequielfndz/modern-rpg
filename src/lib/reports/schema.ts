import { z } from "zod";

export const reportInputSchema = z.object({
  target_type: z.enum(["game", "review", "thread", "reply"]),
  target_id: z.guid(),
  reason: z.enum(["ilegal", "sexual", "spam", "derechos", "otro"]),
  // Vacío queda en null: la tabla no admite detalles vacíos.
  details: z
    .string()
    .trim()
    .max(500)
    .transform((v) => (v === "" ? null : v))
    .nullable(),
});

export type ReportInput = z.infer<typeof reportInputSchema>;
