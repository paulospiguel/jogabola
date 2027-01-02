import { z } from "zod";

export const startCheckoutSchema = z.object({
  tier: z.enum(["basic", "amateur", "pro"]),
  interval: z.enum(["month", "year"]),
});
