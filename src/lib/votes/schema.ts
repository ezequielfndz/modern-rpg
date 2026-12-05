import { z } from "zod";

export const voteInputSchema = z.object({ review_id: z.guid() });
