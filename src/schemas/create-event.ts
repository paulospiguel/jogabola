import { z } from "zod";

// Validate before deriving a team or touching payment settings.
export const createEventSchema = z
  .object({
    timeZone: z
      .string()
      .min(1)
      .max(100)
      .refine(timeZone => {
        try {
          new Intl.DateTimeFormat("en", { timeZone });
          return true;
        } catch {
          return false;
        }
      })
      .optional(),
    requestId: z.string().uuid().optional(),
    teamId: z.number().int().positive().optional(),
    fixtureId: z.number().int().positive().optional(),
    title: z.string().trim().min(1),
    location: z.string().trim().min(1),
    type: z.enum(["game", "training", "challenge"]),
    startDate: z.date().refine(value => value.getTime() > Date.now()),
    endDate: z.date().optional(),
    recurrence: z.enum(["once", "weekly", "monthly"]).optional(),
    recurrenceFrequency: z.enum(["weekly", "monthly"]).optional(),
    recurrenceEndDate: z.date().optional(),
    maxParticipants: z
      .string()
      .regex(/^[1-9]\d*$/)
      .refine(v => Number(v) <= 2147483647)
      .optional(),
    priceCents: z.number().int().min(0).max(2147483647).optional(),
    paymentRequired: z.boolean().optional(),
    paymentDeadlineHours: z.number().int().nonnegative().nullish(),
    rosterOnly: z.boolean().optional(),
    rosterPriorityHours: z.number().int().nonnegative().optional(),
    transferRequiresProof: z.boolean().optional(),
    mbwayEnabled: z.boolean().optional(),
    mbwayPhone: z.string().optional(),
    coverImageUrl: z.string().nullish(),
    invitedPlayers: z.array(z.object({ id: z.string().min(1) })).optional(),
  })
  .refine(data => !data.fixtureId || (data.teamId && !data.recurrenceFrequency))
  .refine(
    data =>
      (!data.endDate || data.endDate > data.startDate) &&
      Boolean(data.recurrenceFrequency) === Boolean(data.recurrenceEndDate) &&
      (data.recurrence === undefined ||
        data.recurrence === (data.recurrenceFrequency ?? "once")) &&
      !(data.recurrenceFrequency && data.endDate),
  );
