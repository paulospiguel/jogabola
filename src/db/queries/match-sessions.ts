import { createHash } from "node:crypto";
import { format } from "date-fns";
import { and, count, eq, isNull } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type { z } from "zod";
import {
  insertCallupAttendance,
  missingRosterInvitations,
  rosterInviteTargets,
} from "@/db/queries/callup-roster";
import { linkNewCallupToFixture } from "@/db/queries/club-calendar";
import {
  queueCallupDeliveries,
  queueEventChange,
} from "@/db/queries/event-callup-deliveries";
import { promoteEventWaitlist } from "@/db/queries/event-waitlist";
import {
  canWithDb,
  getAccessibleTeamIdsWithDb,
  isTeamArchivedWithDb,
  isTeamOwnerWithDb,
  lockTeamForWrite,
  type TeamWriteTransaction,
} from "@/db/queries/team-authz";
import type * as schema from "@/db/schema";
import {
  attendance,
  matchCreationRequests,
  matchReservations,
  matchSessions,
  payments,
  teamPaymentSettings,
  teams,
  user,
} from "@/db/schema";
import { toClubCalendarErrorCode } from "@/lib/club-calendar-errors";
import { resolveEffectiveCapacity } from "@/lib/event-capacity";
import {
  generateRecurringOccurrences,
  type RecurrenceFrequency,
  validateEventRange,
} from "@/lib/event-recurrence";
import { hasEventEnded } from "@/lib/event-time";
import {
  decidePayoutUpdate,
  type MaskedPayoutSettings,
  maskPayoutSettings,
} from "@/lib/payout-reconfigure";
import { resolveEffectivePlanTier } from "@/lib/plan-access";
import { canCreateTeam } from "@/lib/plan-limits";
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
  /** Fixture the new callup is linked to, in the same transaction. */
  fixtureId?: number;
  requestId?: string;
  timeZone?: string;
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
  invitedPlayers?: { id: string }[];
};

export type UpdateMatchSessionInput = {
  title?: string;
  coverImageUrl?: string | null;
  status?: EventStatus;
  startDate?: Date;
  endDate?: Date | null;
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
  db: TeamWriteTransaction,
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
  tx: TeamWriteTransaction,
  userId: string,
  teamId: number,
  form: { mbwayEnabled: boolean; mbwayPhone?: string },
): Promise<DomainResult<null>> {
  await lockTeamForWrite(tx, teamId);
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
async function lockPlanHolder(tx: TeamWriteTransaction, id: string) {
  const [owner] = await tx
    .select({ tier: user.planTier, trialEndsAt: user.trialEndsAt })
    .from(user)
    .where(eq(user.id, id))
    .for("no key update");
  if (!owner) throw new MatchSessionTransactionError("FORBIDDEN");
  return resolveEffectivePlanTier(tx, {
    id,
    planTier: owner.tier,
    trialEndsAt: owner.trialEndsAt,
  });
}

// The actor and key identify the attempt. Only the canonical input digest is stored.
function creationFingerprint(input: CreateMatchSessionInput) {
  const { requestId: _, invitedPlayers, ...fields } = input;
  const normalized = Object.entries(fields)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  const ids = [...new Set(invitedPlayers?.map(player => player.id))].sort();
  return createHash("sha256")
    .update(JSON.stringify([normalized, ids]))
    .digest("hex");
}

async function replayCreation(
  tx: TeamWriteTransaction,
  userId: string,
  teamId: number,
  input: CreateMatchSessionInput,
) {
  if (!input.requestId) return;
  const [previous] = await tx
    .select({
      event: matchSessions,
      fingerprint: matchCreationRequests.fingerprint,
    })
    .from(matchCreationRequests)
    .innerJoin(
      matchSessions,
      eq(matchCreationRequests.eventId, matchSessions.id),
    )
    .where(
      and(
        eq(matchCreationRequests.userId, userId),
        eq(matchCreationRequests.requestId, input.requestId),
      ),
    );
  if (!previous) return;
  if (
    previous.event.teamId !== teamId ||
    previous.fingerprint !== creationFingerprint(input)
  )
    throw new MatchSessionTransactionError("REQUEST_CHANGED");
  const group = previous.event.recurrenceGroupId;
  const events = group
    ? await tx
        .select()
        .from(matchSessions)
        .where(
          and(
            eq(matchSessions.teamId, teamId),
            eq(matchSessions.recurrenceGroupId, group),
          ),
        )
        .orderBy(matchSessions.startsAt)
    : [previous.event];
  return { event: previous.event, events, replayed: true };
}

export async function createMatchSessionsWithPayout(
  db: MatchSessionDb,
  params: {
    userId: string;
    preferredTeamId?: number | null;
    defaultTeamName: string;
    input: CreateMatchSessionInput;
    checkCapacity: (
      teamId: number,
      dates: Date[],
      tx: TeamWriteTransaction,
    ) => Promise<boolean>;
  },
): Promise<
  DomainResult<{
    event: MatchSessionRow;
    events: MatchSessionRow[];
    replayed?: boolean;
  }>
> {
  const { userId, preferredTeamId, defaultTeamName, input } = params;
  const { checkCapacity } = params;

  let resolvedTeamId = input.teamId ?? preferredTeamId ?? null;
  if (!resolvedTeamId) {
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
        timeZone: input.timeZone,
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
      return {
        success: false,
        error: { code: "VALIDATION_RECURRENCE_END_REQUIRED" },
      };
    }
  } else {
    if (input.endDate) {
      const rangeCheck = validateEventRange(
        input.startDate,
        input.endDate,
        input.timeZone,
      );
      if (!rangeCheck.success) {
        return {
          success: false,
          error: { code: `RANGE_${rangeCheck.error}` },
        };
      }
    }
    occurrenceDates = [input.startDate];
  }

  const writesPaymentSettings =
    !!input.priceCents &&
    input.priceCents > 0 &&
    input.mbwayEnabled !== undefined;

  try {
    const result = await db.transaction(async tx => {
      let teamId = resolvedTeamId;
      if (!teamId) {
        const tier = await lockPlanHolder(tx, userId);
        const [usage] = await tx
          .select({ total: count() })
          .from(teams)
          .where(and(eq(teams.ownerId, userId), isNull(teams.archivedAt)));
        if (!canCreateTeam(tier, usage.total))
          throw new MatchSessionTransactionError("PLAN_LIMIT_REACHED");
        // A user can own an auto-created team, transfer it away and need a new
        // one later: the random suffix keeps the slug unique.
        const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
        const slug = `team-${userId.slice(0, 8).toLowerCase()}-${suffix}`;
        const [createdTeam] = await tx
          .insert(teams)
          .values({ name: defaultTeamName, slug, ownerId: userId })
          .returning({ id: teams.id });
        teamId = createdTeam.id;
      } else {
        await lockTeamForWrite(tx, teamId);
        if (!(await canWithDb(tx, userId, teamId, "events.manage")))
          throw new MatchSessionTransactionError("FORBIDDEN");
        if (await isTeamArchivedWithDb(tx, teamId))
          throw new MatchSessionTransactionError("TEAM_ARCHIVED");
        const [team] = await tx
          .select({ owner: teams.ownerId })
          .from(teams)
          .where(eq(teams.id, teamId));
        if (!team?.owner) throw new MatchSessionTransactionError("FORBIDDEN");
        await lockPlanHolder(tx, team.owner);
      }

      const replay = await replayCreation(tx, userId, teamId, input);
      if (replay) return replay;
      if (!(await checkCapacity(teamId, occurrenceDates, tx))) {
        throw new MatchSessionTransactionError("EVENT_LIMIT_REACHED");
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

      const ids = [
        ...new Set((input.invitedPlayers ?? []).map(player => player.id)),
      ];
      const targets = await rosterInviteTargets(tx, teamId, ids);
      if (targets.length !== ids.length)
        throw new MatchSessionTransactionError("ROSTER_CHANGED");
      const baseValues = {
        teamId,
        title: input.title,
        createdBy: userId,
        eventType: input.type,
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

      if (targets.length) {
        for (const event of events) {
          const uniqueTargets = await missingRosterInvitations(
            tx,
            event.id,
            targets,
          );
          const added = await insertCallupAttendance(
            tx,
            event.id,
            uniqueTargets,
          );
          await queueCallupDeliveries(tx, event, {
            attendanceIds: added.map(row => row.id),
            requestedBy: userId,
            kind: "invitation",
          });
        }
      }

      if (input.fixtureId)
        await linkNewCallupToFixture(tx, userId, {
          fixtureId: input.fixtureId,
          teamId,
          matchSessionId: events[0].id,
        });

      if (input.requestId)
        await tx.insert(matchCreationRequests).values({
          userId,
          requestId: input.requestId,
          eventId: events[0].id,
          fingerprint: creationFingerprint(input),
        });
      return { event: events[0], events };
    });

    return { success: true, data: result };
  } catch (error) {
    if (error instanceof MatchSessionTransactionError) {
      return { success: false, error: { code: error.code } };
    }
    if (input.fixtureId) {
      const code = toClubCalendarErrorCode(error, "write");
      if (code !== "UNKNOWN_ERROR") {
        return { success: false, error: { code } };
      }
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

      await lockTeamForWrite(tx, existingEvent.teamId);
      const [current] = await tx
        .select()
        .from(matchSessions)
        .where(eq(matchSessions.id, eventId))
        .for("update");
      if (!current) throw new MatchSessionTransactionError("EVENT_NOT_FOUND");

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
      if (current.status === "completed" || hasEventEnded(current)) {
        throw new MatchSessionTransactionError("EVENT_CLOSED");
      }

      const startsAt = input.startDate ?? current.startsAt;
      const endsAt =
        input.endDate === undefined ? current.endsAt : input.endDate;
      if (endsAt && !validateEventRange(startsAt, endsAt).success) {
        throw new MatchSessionTransactionError("INVALID_DATE_RANGE");
      }
      const moved = startsAt.getTime() !== current.startsAt.getTime();
      // A past date would close the callup and leave no way to correct it.
      if (moved && startsAt.getTime() <= Date.now()) {
        throw new MatchSessionTransactionError("EVENT_DATE_PAST");
      }
      if (
        input.priceCents !== undefined &&
        input.priceCents !== (current.priceCents ?? 0)
      ) {
        const [confirmed, financial] = await Promise.all([
          tx
            .select({ id: attendance.id })
            .from(attendance)
            .where(
              and(
                eq(attendance.matchSessionId, eventId),
                eq(attendance.status, "confirmed"),
              ),
            )
            .limit(1),
          tx
            .select({ id: payments.id })
            .from(payments)
            .innerJoin(
              matchReservations,
              eq(matchReservations.id, payments.matchReservationId),
            )
            .where(eq(matchReservations.matchSessionId, eventId))
            .limit(1),
        ]);
        if (confirmed.length || financial.length)
          throw new MatchSessionTransactionError("EVENT_PRICE_LOCKED");
      }
      const capacity =
        input.maxParticipants !== undefined
          ? Number.parseInt(input.maxParticipants, 10)
          : current.capacity;
      if (input.maxParticipants !== undefined) {
        const [confirmed] = await tx
          .select({ value: count() })
          .from(attendance)
          .where(
            and(
              eq(attendance.matchSessionId, eventId),
              eq(attendance.status, "confirmed"),
            ),
          );
        if (confirmed.value > resolveEffectiveCapacity(capacity))
          throw new MatchSessionTransactionError("CAPACITY_BELOW_CONFIRMED");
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
          ...(input.endDate !== undefined && { endsAt: input.endDate }),
          ...(input.recurrence && { recurrence: input.recurrence }),
          ...(input.location && { location: input.location }),
          ...(input.maxParticipants !== undefined && {
            capacity,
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

      if (
        resolveEffectiveCapacity(event.capacity) >
        resolveEffectiveCapacity(current.capacity)
      )
        await promoteEventWaitlist(tx, event);

      const off = (status: string) =>
        status === "cancelled" || status === "canceled";
      if (off(event.status) !== off(current.status))
        await queueEventChange(tx, event, {
          kind: off(event.status) ? "cancelled" : "changed",
          actorId: userId,
        });
      else if (moved || event.location !== current.location)
        await queueEventChange(tx, event, { kind: "changed", actorId: userId });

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
