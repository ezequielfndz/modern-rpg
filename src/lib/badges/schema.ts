import { z } from "zod";
import { BACKGROUND_IDS } from "./backgrounds";

export const cosmeticsInputSchema = z.object({
  featured_badge: z
    .string()
    .regex(/^[a-z_]{1,40}$/)
    .nullable(),
  background: z.enum(BACKGROUND_IDS as [string, ...string[]]),
});
