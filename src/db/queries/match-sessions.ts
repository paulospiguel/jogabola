import { format } from "date-fns";
import { eq } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type { z } from "zod";
import {
  canWithDb,
  getAccessibleTeamIdsWithDb,
  isTeamArchivedWithDb,
  isTeamOwnerWithDb,
} from "@/db/queries/team-authz";
import type * as schema from "@/db/schema";
import {
  attendance,
  matchSessions,
  teamPaymentSettings,
  teams,
} from "@/db/schema";
import {
  generateRecurringOccurrences,
  type RecurrenceFrequency,
  validateEventRange,
} from "@/lib/event-recurrence";
import {
  decidePayoutUpdate,
  type MaskedPayoutSettings,
  maskPayoutSettings,
} from "@/lib/payout-reconfigure";
import type { StaffPermission } from "@/lib/staff-permissions";
import { slugify } from "@/lib/utils";
import type { upsertTeamPaymentSettingsSchema } from "@/schemas/payments.schema";
import type { EventStatus } from "@/types/events";

export type MatchSessionDb = PostgresJsDatabase<typeof schema>;

type PaymentSettingsRow = typeof teamPaymentSettings.$inferSelect;
type MatchSessionRow = typeof matchSessions.$inferSelect;

export type UpsertTeamPaymentSettingsInput = z.infer<
  typeof upsertTeamPaymentSettingsSchema
>;

export type CreateMatchSessionInput = {
  title: string;
  description?: string;
  coverImageUrl?: string | null;
  type: "game" | "training" | "challenge";
  location: string;
  startDate: Date;
  endDate?: Date;
  maxParticipants?: string;
  isPublic?: boolean;
  organizerId?: string;
  recurrence?: string;
  recurrenceFrequency?: RecurrenceFrequency;
  recurrenceEndDate?: Date;
  teamId?: number;
  priceCents?: number;
  paymentRequired?: boolean;
  paymentDeadlineHours?: number | null;
  rosterOnly?: boolean;
  rosterPriorityHours?: number;
  transferRequiresProof?: boolean;
  mbwayEnabled?: boolean;
  mbwayPhone?: string;
  invitedPlayers?: {
    id: string;
    name: string;
    email?: string | null;
    isVerified?: boolean | null;
  }[];
};

export type UpdateMatchSessionInput = {
  title?: string;
  coverImageUrl?: string | null;
  status?: EventStatus;
  startDate?: Date;
  endDate?: Date;
  recurrence?: string;
  location?: string;
  maxParticipants?: string;
  priceCents?: number;
  paymentRequired?: boolean;
  paymentDeadlineHours?: number | null;
  rosterOnly?: boolean;
  transferRequiresProof?: boolean;
  mbwayEnabled?: boolean;
  mbwayPhone?: string;
};

type DomainResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string } };

class MatchSessionTransactionError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

export type TeamAuthzAdapter = {
  can: (
    userId: string,
    teamId: number,
    permission: StaffPermission,
  ) => Promise<boolean>;
  isTeamOwner: (userId: string, teamId: number) => Promise<boolean>;
  isTeamArchived?: (teamId: number) => Promise<boolean>;
};

/**
 * Persists team payment settings after verifying `payments.manage` and ADR 0006
 * payout-reconfiguration rules.
 */
export async function upsertTeamPaymentSettingsForUser(
  db: MatchSessionDb,
  userId: string,
  data: UpsertTeamPaymentSettingsInput,
  authz?: TeamAuthzAdapter,
): Promise<DomainResult<MaskedPayoutSettings<PaymentSettingsRow> | null>> {
  const canManage = authz
    ? await authz.can(userId, data.teamId, "payments.manage")
    : await canWithDb(db, userId, data.teamId, "payments.manage");
  if (!canManage) {
    return { success: false, error: { code: "FORBIDDEN" } };
  }

  const archived = authz
    ? authz.isTeamArchived
      ? await authz.isTeamArchived(data.teamId)
      : false
    : await isTeamArchivedWithDb(db, data.teamId);
  if (archived) {
    return { success: false, error: { code: "TEAM_ARCHIVED" } };
  }

  const existing = await db.query.teamPaymentSettings.findFirst({
    where: eq(teamPaymentSettings.teamId, data.teamId),
  });

  if (existing) {
    // After a transfer, only the new owner can re-enable online methods,
    // and only with fresh details (ADR 0006).
    const flagged = existing.payoutReconfigureRequiredAt != null;
    const ownerCheck = flagged
      ? authz
        ? await authz.isTeamOwner(userId, data.teamId)
        : await isTeamOwnerWithDb(db, userId, data.teamId)
      : false;
    const decision = decidePayoutUpdate({
      flagged,
      isOwner: ownerCheck,
      payload: data,
    });
    if (!decision.allowed) {
      return {
        success: false,
        error: { code: "PAYOUT_RECONFIGURE_REQUIRED" },
      };
    }

    const [updated] = await db
      .update(teamPaymentSettings)
      .set({
        ...decision.payload,
        ...(decision.clearFlag && { payoutReconfigureRequiredAt: null }),
        updatedAt: new Date(),
      })
      .where(eq(teamPaymentSettings.teamId, data.teamId))
      .returning();
    return { success: true, data: maskPayoutSettings(updated) };
  }

  const [created] = await db
    .insert(teamPaymentSettings)
    .values(data)
    .returning();
  return { success: true, data: maskPayoutSettings(created) };
}

/**
 * Applies the event form's MB WAY side effect inside the active transaction,
 * preserving other payment methods and enforcing `payments.manage` + ADR 0006.
 */
async function applyEventFormMbwaySettings(
  tx: MatchSessionDb,
  userId: string,
  teamId: number,
  form: { mbwayEnabled: boolean; mbwayPhone?: string },
): Promise<DomainResult<null>> {
  const existing = await tx.query.teamPaymentSettings.findFirst({
    where: eq(teamPaymentSettings.teamId, teamId),
  });

  const phone = form.mbwayPhone?.trim();
  const payload: UpsertTeamPaymentSettingsInput = {
    teamId,
    mbwayEnabled: form.mbwayEnabled,
    ...(phone ? { mbwayPhone: phone } : {}),
    cashEnabled: existing?.cashEnabled ?? true,
    stripeEnabled: existing?.stripeEnabled ?? false,
    transferEnabled: existing?.transferEnabled ?? false,
  };

  const result = await upsertTeamPaymentSettingsForUser(tx, userId, payload);
  if (!result.success) return result;
  return { success: true, data: null };
}

function buildEventSlug(title: string, startsAt: Date): string {
  const eventIdRandom = crypto.randomUUID().split("-")[0];
  const dateStr = format(startsAt, "yyyy-MM-dd");
  return slugify(`${title}-${dateStr}-${eventIdRandom}`);
}

/**
 * Creates one or more MatchSessions (and optional auto-created team, MB WAY
 * payment settings side-effect, and invited player attendance) atomically.
 */
export async function createMatchSessionsWithPayout(
  db: MatchSessionDb,
  params: {
    userId: string;
    preferredTeamId?: number | null;
    defaultTeamName: string;
    input: CreateMatchSessionInput;
    checkCapacity?: (teamId: number, dates: Date[]) => Promise<boolean>;
  },
): Promise<
  DomainResult<{ event: MatchSessionRow; events: MatchSessionRow[] }>
> {
  const { userId, preferredTeamId, defaultTeamName, input } = params;
  const checkCapacity = params.checkCapacity ?? (async () => true);

  let resolvedTeamId = input.teamId ?? preferredTeamId ?? null;
  if (resolvedTeamId) {
    const canAccessTeam = await canWithDb(
      db,
      userId,
      resolvedTeamId,
      "events.manage",
    );
    if (!canAccessTeam) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (await isTeamArchivedWithDb(db, resolvedTeamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }
  } else {
    // Fallback: first active accessible team where the user manages events. A
    // roster-only or archived team is skipped; with none, a team is
    // auto-created inside the transaction below.
    const accessibleTeamIds = await getAccessibleTeamIdsWithDb(db, userId);
    for (const candidateId of accessibleTeamIds) {
      if (
        !(await isTeamArchivedWithDb(db, candidateId)) &&
        (await canWithDb(db, userId, candidateId, "events.manage"))
      ) {
        resolvedTeamId = candidateId;
        break;
      }
    }
  }

  let occurrenceDates: Date[];
  if (input.recurrenceFrequency) {
    if (input.endDate) {
      return {
        success: false,
        error: { code: "VALIDATION_RECURRENCE_AND_RANGE_EXCLUSIVE" },
      };
    }
    if (input.recurrenceEndDate) {
      const occurrences = generateRecurringOccurrences({
        start: input.startDate,
        frequency: input.recurrenceFrequency,
        endDate: input.recurrenceEndDate,
      });
      if (!occurrences.success) {
        return {
          success: false,
          error: { code: `RECURRENCE_${occurrences.error}` },
        };
      }
      occurrenceDates = occurrences.occurrences;
    } else {
      occurrenceDates = [input.startDate];
    }
  } else {
    if (input.endDate) {
      const rangeCheck = validateEventRange(input.startDate, input.endDate);
      if (!rangeCheck.success) {
        return {
          success: false,
          error: { code: `RANGE_${rangeCheck.error}` },
        };
      }
    }
    occurrenceDates = [input.startDate];
  }

  if (
    resolvedTeamId &&
    !(await checkCapacity(resolvedTeamId, occurrenceDates))
  ) {
    return { success: false, error: { code: "EVENT_LIMIT_REACHED" } };
  }

  const writesPaymentSettings =
    !!input.priceCents &&
    input.priceCents > 0 &&
    input.mbwayEnabled !== undefined;

  try {
    const result = await db.transaction(async tx => {
      let teamId = resolvedTeamId;
      if (!teamId) {
        // A user can own an auto-created team, transfer it away and need a new
        // one later: the random suffix keeps the slug unique.
        const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
        const slug = `team-${userId.slice(0, 8).toLowerCase()}-${suffix}`;
        const [createdTeam] = await tx
          .insert(teams)
          .values({ name: defaultTeamName, slug, ownerId: userId })
          .returning({ id: teams.id });
        teamId = createdTeam.id;

        if (!(await checkCapacity(teamId, occurrenceDates))) {
          throw new MatchSessionTransactionError("EVENT_LIMIT_REACHED");
        }
      }

      if (writesPaymentSettings && input.mbwayEnabled !== undefined) {
        const payoutResult = await applyEventFormMbwaySettings(
          tx,
          userId,
          teamId,
          {
            mbwayEnabled: input.mbwayEnabled,
            mbwayPhone: input.mbwayPhone,
          },
        );
        if (!payoutResult.success) {
          throw new MatchSessionTransactionError(payoutResult.error.code);
        }
      }

      const baseValues = {
        teamId,
        title: input.title,
        coverImageUrl: input.coverImageUrl ?? null,
        location: input.location,
        capacity: input.maxParticipants
          ? Number.parseInt(input.maxParticipants, 10)
          : null,
        currency: "EUR",
        priceCents: input.priceCents ?? 0,
        paymentRequired: input.paymentRequired ?? false,
        paymentDeadlineHours: input.paymentDeadlineHours ?? null,
        rosterOnly: input.rosterOnly ?? false,
        rosterPriorityHours: input.rosterPriorityHours ?? 0,
        transferRequiresProof: input.transferRequiresProof ?? true,
      };

      const recurrenceFrequency = input.recurrenceFrequency;
      const recurrenceGroupId = recurrenceFrequency
        ? crypto.randomUUID()
        : null;
      const events = recurrenceFrequency
        ? await tx
            .insert(matchSessions)
            .values(
              occurrenceDates.map(startsAt => ({
                ...baseValues,
                slug: buildEventSlug(input.title, startsAt),
                startsAt,
                recurrence: recurrenceFrequency,
                recurrenceGroupId,
              })),
            )
            .returning()
        : await tx
            .insert(matchSessions)
            .values({
              ...baseValues,
              slug: buildEventSlug(input.title, input.startDate),
              startsAt: input.startDate,
              endsAt: input.endDate,
              recurrence: input.recurrence || "once",
            })
            .returning();

      const invitedPlayers = input.invitedPlayers ?? [];
      if (invitedPlayers.length > 0) {
        await Promise.all(
          events.flatMap(createdEvent =>
            invitedPlayers.map(player =>
              player.isVerified
                ? tx
                    .insert(attendance)
                    .values({
                      matchSessionId: createdEvent.id,
                      playerId: player.id,
                      status: "pending",
                    })
                    .onConflictDoUpdate({
                      target: [attendance.matchSessionId, attendance.playerId],
                      set: { status: "pending", updatedAt: new Date() },
                    })
                : tx.insert(attendance).values({
                    matchSessionId: createdEvent.id,
                    guestName: player.name,
                    guestEmail: player.email ?? null,
                    status: "pending",
                  }),
            ),
          ),
        );
      }

      return { event: events[0], events };
    });

    return { success: true, data: result };
  } catch (error) {
    if (error instanceof MatchSessionTransactionError) {
      return { success: false, error: { code: error.code } };
    }
    throw error;
  }
}

/**
 * Updates a MatchSession and (when applicable) the team's MB WAY payment
 * settings atomically inside one transaction.
 */
export async function updateMatchSessionWithPayout(
  db: MatchSessionDb,
  params: {
    userId: string;
    eventId: number;
    input: UpdateMatchSessionInput;
  },
): Promise<DomainResult<MatchSessionRow>> {
  const { userId, eventId, input } = params;

  try {
    const updated = await db.transaction(async tx => {
      const existingEvent = await tx.query.matchSessions.findFirst({
        columns: { teamId: true },
        where: eq(matchSessions.id, eventId),
      });

      if (!existingEvent) {
        throw new MatchSessionTransactionError("EVENT_NOT_FOUND");
      }

      const canAccessTeam = await canWithDb(
        tx,
        userId,
        existingEvent.teamId,
        "events.manage",
      );
      if (!canAccessTeam) {
        throw new MatchSessionTransactionError("FORBIDDEN");
      }
      if (await isTeamArchivedWithDb(tx, existingEvent.teamId)) {
        throw new MatchSessionTransactionError("TEAM_ARCHIVED");
      }

      const writesPaymentSettings =
        input.priceCents !== undefined &&
        input.priceCents > 0 &&
        input.mbwayEnabled !== undefined;

      if (writesPaymentSettings && input.mbwayEnabled !== undefined) {
        const payoutResult = await applyEventFormMbwaySettings(
          tx,
          userId,
          existingEvent.teamId,
          {
            mbwayEnabled: input.mbwayEnabled,
            mbwayPhone: input.mbwayPhone,
          },
        );
        if (!payoutResult.success) {
          throw new MatchSessionTransactionError(payoutResult.error.code);
        }
      }

      const [event] = await tx
        .update(matchSessions)
        .set({
          ...(input.title !== undefined && { title: input.title }),
          ...(input.coverImageUrl !== undefined && {
            coverImageUrl: input.coverImageUrl,
          }),
          ...(input.status && { status: input.status }),
          ...(input.startDate && { startsAt: input.startDate }),
          ...(input.endDate && { endsAt: input.endDate }),
          ...(input.recurrence && { recurrence: input.recurrence }),
          ...(input.location && { location: input.location }),
          ...(input.maxParticipants !== undefined && {
            capacity: input.maxParticipants
              ? Number.parseInt(input.maxParticipants, 10)
              : null,
          }),
          ...(input.priceCents !== undefined && {
            priceCents: input.priceCents,
          }),
          ...(input.paymentRequired !== undefined && {
            paymentRequired: input.paymentRequired,
          }),
          ...(input.paymentDeadlineHours !== undefined && {
            paymentDeadlineHours: input.paymentDeadlineHours,
          }),
          ...(input.rosterOnly !== undefined && {
            rosterOnly: input.rosterOnly,
          }),
          ...(input.transferRequiresProof !== undefined && {
            transferRequiresProof: input.transferRequiresProof,
          }),
          updatedAt: new Date(),
        })
        .where(eq(matchSessions.id, eventId))
        .returning();

      return event;
    });

    return { success: true, data: updated };
  } catch (error) {
    if (error instanceof MatchSessionTransactionError) {
      return { success: false, error: { code: error.code } };
    }
    throw error;
  }
}
