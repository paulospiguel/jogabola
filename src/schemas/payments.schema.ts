import { z } from "zod";

export const PAYMENT_METHODS = ["stripe", "mbway", "cash", "transfer"] as const;

export const paymentReviewSchema = z.object({
  paymentId: z.number().int().positive(),
  reviewerId: z.string().min(1),
  version: z
    .string()
    .max(96)
    .regex(/^\d+:\d*:\d+:\d+:\d*$/),
});

export const createPaymentSchema = z
  .object({
    matchReservationId: z
      .number()
      .int()
      .positive({ message: "VALIDATION_RESERVATION_REQUIRED" }),
    method: z.enum(PAYMENT_METHODS),
    declared: z.boolean().default(false),
  })
  .refine(
    data =>
      !data.declared || data.method === "mbway" || data.method === "transfer",
    {
      path: ["declared"],
    },
  );

export const submitPaymentProofSchema = z.preprocess(
  input =>
    input instanceof FormData
      ? {
          paymentId: Number(input.get("paymentId")),
          file: input.get("file"),
          notes: input.get("notes") ?? undefined,
        }
      : undefined,
  z.object({
    paymentId: z
      .number()
      .int()
      .positive({ message: "VALIDATION_PAYMENT_REQUIRED" }),
    file: z.instanceof(File),
    notes: z
      .string()
      .max(500, { message: "VALIDATION_NOTES_TOO_LONG" })
      .optional(),
  }),
);

export const upsertTeamPaymentSettingsSchema = z.object({
  teamId: z.number().int().positive(),
  stripeEnabled: z.boolean().default(false),
  stripeAccountId: z.string().optional(),
  mbwayEnabled: z.boolean().default(false),
  mbwayPhone: z
    .string()
    .regex(/^\+?[0-9\s]{9,15}$/, "Número inválido")
    .optional()
    .or(z.literal("")),
  mbwayName: z.string().max(80).optional(),
  cashEnabled: z.boolean().default(true),
  cashInstructions: z.string().max(300).optional(),
  transferEnabled: z.boolean().default(false),
  transferIban: z.preprocess(
    val => (typeof val === "string" ? val.replace(/\s+/g, "") : val),
    z
      .string()
      .regex(/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/i, "IBAN inválido")
      .optional()
      .or(z.literal("")),
  ),
  transferName: z.string().max(80).optional(),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type SubmitPaymentProofInput = z.infer<typeof submitPaymentProofSchema>;
export type UpsertTeamPaymentSettingsInput = z.infer<
  typeof upsertTeamPaymentSettingsSchema
>;
