"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { and, eq, gt, gte, inArray, lt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { PAYMENT_STATUS, type PaymentStatus } from "@/constants/payments";
import { db } from "@/db/client";
import { eventChangeRecipients } from "@/db/queries/event-callup-deliveries";
import { queryEventByIdOrSlug, queryEvents } from "@/db/queries/events";
import {
  type CreateMatchSessionInput,
  createMatchSessionsWithPayout,
  type UpdateMatchSessionInput,
  updateMatchSessionWithPayout,
} from "@/db/queries/match-sessions";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import {
  matchReservations,
  matchSessions,
  notifications,
  payments,
  teams,
} from "@/db/schema";
import { getAuthUser, withAuthAction } from "@/lib/action-helpers";
import { trackServerEvent } from "@/lib/analytics-server";
import {
  scheduleCallupEmails,
  scheduleDeletionEmails,
} from "@/lib/callup-email-delivery";
import { callupText } from "@/lib/callup-messages";
import { hasEventEnded } from "@/lib/event-time";
import { resolveEventType } from "@/lib/event-type";
import { isEnabled } from "@/lib/features";
import { eventNotificationParams } from "@/lib/notification-text";
import { hasEventCapacity } from "@/lib/plan-usage";
import {
  getPresignedUploadUrl,
  getR2PublicUrl,
  isR2Configured,
} from "@/lib/s3";
import { classifyErrorSafely } from "@/lib/safe-error";
import { canReadSharedEvent } from "@/lib/shared-event-access";
import { can, canViewTeam, isTeamArchived } from "@/lib/team-authz";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import { createEventSchema, updateEventSchema } from "@/schemas/create-event";
import {
  EVENT_COVER_ALLOWED_TYPES,
  EVENT_COVER_MAX_SIZE_BYTES,
  requestEventCoverUploadUrlSchema,
} from "@/schemas/event-cover.schema";
import type { EventStatus } from "@/types/events";

const COVER_EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const ALLOWED_COVER_TYPES: ReadonlySet<string> = new Set(
  EVENT_COVER_ALLOWED_TYPES,
);

export const requestEventCoverUploadUrl = withAuthAction(
  requestEventCoverUploadUrlSchema,
  async (authUser, data) => {
    if (data.teamId) {
      if (!(await can(authUser.id, data.teamId, "events.manage"))) {
        return { success: false, error: { code: "FORBIDDEN" } };
      }
      if (await isTeamArchived(data.teamId)) {
        return { success: false, error: { code: "TEAM_ARCHIVED" } };
      }
    }

    const normalized = data.contentType.trim().toLowerCase();
    const contentType = normalized === "image/jpg" ? "image/jpeg" : normalized;
    if (!ALLOWED_COVER_TYPES.has(contentType)) {
      return { success: false, error: { code: "INVALID_FILE_TYPE" } };
    }
    if (data.sizeBytes > EVENT_COVER_MAX_SIZE_BYTES) {
      return { success: false, error: { code: "FILE_TOO_LARGE" } };
    }

    if (!isR2Configured()) {
      return { success: false, error: { code: "STORAGE_NOT_CONFIGURED" } };
    }

    const ext = COVER_EXT_BY_TYPE[contentType] ?? "jpg";
    const key = `event-covers/${authUser.id}/${randomUUID()}.${ext}`;

    try {
      const uploadUrl = await getPresignedUploadUrl(key, contentType);
      const publicUrl = getR2PublicUrl(key);
      return {
        success: true as const,
        data: {
          uploadUrl,
          publicUrl,
          headers: { "Content-Type": contentType },
        },
      };
    } catch (error) {
      console.error(
        "matchSessions:requestEventCoverUploadUrl failed",
        classifyErrorSafely(error),
      );
      return { success: false, error: { code: "PRESIGNED_URL_ERROR" } };
    }
  },
);

export async function uploadLocalEventCover(formData: FormData) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  if (process.env.NODE_ENV !== "development" || isR2Configured()) {
    return { success: false as const, error: { code: "FORBIDDEN" } };
  }

  const rawTeamId = formData.get("teamId");
  const parsedTeamId =
    typeof rawTeamId === "string" && rawTeamId.trim().length > 0
      ? Number(rawTeamId)
      : undefined;
  if (parsedTeamId !== undefined) {
    if (!Number.isInteger(parsedTeamId) || parsedTeamId <= 0) {
      return { success: false as const, error: { code: "TEAM_NOT_FOUND" } };
    }
    if (!(await can(authUser.id, parsedTeamId, "events.manage"))) {
      return { success: false as const, error: { code: "FORBIDDEN" } };
    }
    if (await isTeamArchived(parsedTeamId)) {
      return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
    }
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false as const, error: { code: "INVALID_FILE_TYPE" } };
  }

  const normalized = file.type.trim().toLowerCase();
  const contentType = normalized === "image/jpg" ? "image/jpeg" : normalized;
  if (!ALLOWED_COVER_TYPES.has(contentType)) {
    return { success: false as const, error: { code: "INVALID_FILE_TYPE" } };
  }
  if (file.size > EVENT_COVER_MAX_SIZE_BYTES) {
    return { success: false as const, error: { code: "FILE_TOO_LARGE" } };
  }

  const ext = COVER_EXT_BY_TYPE[contentType] ?? "jpg";
  const fileName = `${randomUUID()}.${ext}`;
  const uploadDir = resolve(process.cwd(), "public/uploads/event-covers");
  await mkdir(uploadDir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(resolve(uploadDir, fileName), buffer);

  return {
    success: true as const,
    data: { coverImageUrl: `/uploads/event-covers/${fileName}` },
  };
}

function toEventStatus(status: string): EventStatus {
  if (status === "confirmed" || status === "completed") return status;
  if (status === "cancelled" || status === "canceled") return "cancelled";
  return "scheduled";
}

export async function createEvent(input: CreateMatchSessionInput) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const parsed = createEventSchema.safeParse(input);
  if (!parsed.success)
    return { success: false as const, error: { code: "INVALID_CALLUP" } };
  const t = await getTranslations("arenaCreateTeam");
  const result = await createMatchSessionsWithPayout(db, {
    userId: authUser.id,
    preferredTeamId: authUser.teamId,
    defaultTeamName: t("defaultTeamName"),
    input: parsed.data,
    checkCapacity: hasEventCapacity,
  });

  if (!result.success) {
    return result;
  }

  const { event, events } = result.data;
  if (input.invitedPlayers?.length)
    scheduleCallupEmails(events.map(row => row.id));

  if (!result.data.replayed)
    await trackServerEvent(authUser.id, "event_created", {
      event_id: event.id,
      event_type: input.type,
      payment_required: input.paymentRequired ?? false,
      roster_only: input.rosterOnly ?? false,
      price_cents: input.priceCents ?? 0,
      is_recurring: Boolean(input.recurrenceFrequency),
      occurrence_count: events.length,
    });

  revalidatePath("/arena");
  revalidatePath("/arena/events");
  for (const createdEvent of events) {
    revalidatePath(`/event/${createdEvent.shareToken}`);
  }
  return { success: true as const, data: toEventView(event) };
}

/**
 * Updates an existing event.
 *
 * NOTE: `teamId` is intentionally excluded from the input type and from the
 * database `.set()` call. An event's team is permanently bound at creation
 * time and MUST NOT be changed after the fact — participants, payments, and
 * chat messages are all scoped to that team relationship.
 */
export async function updateEvent(
  eventId: number,
  input: UpdateMatchSessionInput & {
    /** @deprecated teamId is immutable — passing this field has no effect and will be ignored */
    teamId?: never;
  },
) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const parsed = updateEventSchema.safeParse(input);
  if (!parsed.success || !Number.isSafeInteger(eventId) || eventId <= 0) {
    return { success: false as const, error: { code: "INVALID_CALLUP" } };
  }
  const result = await updateMatchSessionWithPayout(db, {
    userId: authUser.id,
    eventId,
    input: parsed.data,
  });

  if (!result.success) {
    return result;
  }

  revalidatePath("/arena/events");
  revalidatePath(`/arena/events/${eventId}`);
  revalidatePath(`/event/${result.data.shareToken}`);
  scheduleCallupEmails([eventId]);
  return { success: true as const, data: toEventView(result.data) };
}

export async function getEvent(eventId: number | string) {
  const eventData = await queryEventByIdOrSlug(eventId);
  if (!eventData) {
    return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
  }
  if (!(await canReadSharedEvent(eventData, eventId))) {
    return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
  }
  const team =
    isEnabled("fines") && (eventData.priceCents ?? 0) > 0
      ? await db.query.teams.findFirst({
          columns: { cancellationFineCents: true },
          where: eq(teams.id, eventData.teamId),
        })
      : null;
  return {
    success: true as const,
    data: {
      ...toEventView(eventData),
      cancellationFineCents: team?.cancellationFineCents ?? 0,
    },
  };
}

export async function getCalendarEvents(
  from: Date,
  to: Date,
  teamId?: number | string,
) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  let resolvedTeamId: number | null = null;
  if (teamId !== undefined && teamId !== "") {
    const parsed = Number(teamId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return { success: false as const, error: { code: "TEAM_NOT_FOUND" } };
    }
    resolvedTeamId = parsed;
  } else {
    resolvedTeamId = Number(authUser.teamId ?? 0) || null;
    if (!resolvedTeamId) {
      const activeTeams = await listMyTeamSummaries(authUser.id);
      resolvedTeamId = activeTeams[0]?.id ?? null;
    }
  }

  if (!resolvedTeamId) {
    return { success: true as const, data: [] };
  }

  const canAccessTeam = await canViewTeam(authUser.id, resolvedTeamId);
  if (!canAccessTeam) {
    return { success: false as const, error: { code: "TEAM_NOT_FOUND" } };
  }

  const events = await db
    .select()
    .from(matchSessions)
    .where(
      and(
        gte(matchSessions.startsAt, from),
        lt(matchSessions.startsAt, to),
        eq(matchSessions.teamId, resolvedTeamId),
      ),
    )
    .orderBy(matchSessions.startsAt);
  return {
    success: true as const,
    data: events.map(event => ({
      ...event,
      eventType: resolveEventType(event.title, event.eventType),
      status: toEventStatus(event.status),
    })),
  };
}

export async function getEvents(options?: {
  agenda?: boolean;
  limit?: number;
  organizerId?: string;
  status?: string;
  upcomingOnly?: boolean;
  teamId?: number | string;
}) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const { limit = 10, upcomingOnly = true, teamId } = options || {};
  let resolvedTeamId: number | null = null;

  if (teamId !== undefined && teamId !== "") {
    const parsed = Number(teamId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return { success: false as const, error: { code: "TEAM_NOT_FOUND" } };
    }
    resolvedTeamId = parsed;
  } else {
    resolvedTeamId = Number(authUser.teamId ?? 0) || null;
    if (!resolvedTeamId) {
      const activeTeams = await listMyTeamSummaries(authUser.id);
      resolvedTeamId = activeTeams[0]?.id ?? null;
    }
  }

  if (!resolvedTeamId) {
    return { success: true as const, data: [] };
  }

  const canAccessTeam = await canViewTeam(authUser.id, resolvedTeamId);
  if (!canAccessTeam) {
    return { success: false as const, error: { code: "TEAM_NOT_FOUND" } };
  }

  const events = await queryEvents({
    ...(options?.agenda === true ? { agenda: true } : {}),
    limit:
      options?.agenda === true
        ? Math.min(50, Math.max(1, Math.trunc(limit) || 10))
        : limit,
    upcomingOnly,
    teamId: resolvedTeamId,
  });
  return { success: true as const, data: events.map(toEventView) };
}

function toEventView(
  event: typeof matchSessions.$inferSelect & { confirmedCount?: number },
) {
  return {
    id: event.id,
    slug: event.shareToken,
    teamId: event.teamId,
    title: event.title,
    description: null,
    type: resolveEventType(event.title, event.eventType),
    location: event.location,
    city: null,
    country: null,
    startDate: event.startsAt,
    endDate: event.endsAt,
    gameStyle: null,
    experienceLevel: null,
    minAge: null,
    maxAge: null,
    gender: null,
    positionNeeded: null,
    participationCriteria: {} as Record<string, unknown>,
    currentParticipants: String(event.confirmedCount ?? 0),
    maxParticipants: event.capacity?.toString() ?? null,
    priceCents: event.priceCents ?? 0,
    currency: event.currency || "EUR",
    paymentRequired: event.paymentRequired,
    paymentDeadlineHours: event.paymentDeadlineHours ?? null,
    rosterOnly: event.rosterOnly ?? false,
    rosterPriorityHours: event.rosterPriorityHours ?? 0,
    organizerId: "",
    organizer: null,
    language: null,
    images: event.coverImageUrl ? [event.coverImageUrl] : ([] as string[]),
    coverImageUrl: event.coverImageUrl ?? null,
    status: toEventStatus(event.status),
    recurrence: event.recurrence,
    recurrenceGroupId: event.recurrenceGroupId,
    transferRequiresProof: event.transferRequiresProof,
    createdAt: event.createdAt ?? new Date(),
    updatedAt: event.updatedAt ?? new Date(),
  };
}

// Even a pending payment means that someone owes or sent money.
const EVENT_PAYMENT_STATUSES: PaymentStatus[] = [
  PAYMENT_STATUS.PAID,
  PAYMENT_STATUS.PAID_UNVERIFIED,
  PAYMENT_STATUS.APPROVED,
  PAYMENT_STATUS.REVIEW_REQUIRED,
  PAYMENT_STATUS.PENDING,
];

async function eventHasPayments(
  executor: Pick<typeof db, "select">,
  eventId: number,
) {
  const [payment] = await executor
    .select({ id: payments.id })
    .from(payments)
    .innerJoin(
      matchReservations,
      eq(payments.matchReservationId, matchReservations.id),
    )
    .where(
      and(
        eq(matchReservations.matchSessionId, eventId),
        gt(payments.amountCents, 0),
        inArray(payments.status, EVENT_PAYMENT_STATUSES),
      ),
    )
    .limit(1);
  return Boolean(payment);
}

export async function checkEventDeletable(eventId: number) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const existingEvent = await db.query.matchSessions.findFirst({
    columns: { id: true, teamId: true },
    where: eq(matchSessions.id, eventId),
  });
  if (!existingEvent) {
    return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
  }

  const canManage = await can(
    authUser.id,
    existingEvent.teamId,
    "events.manage",
  );
  if (!canManage) {
    return { success: false as const, error: { code: "FORBIDDEN" } };
  }

  const hasPayments = await eventHasPayments(db, eventId);
  return { success: true as const, data: { hasPayments } };
}

export async function deleteEvent(eventId: number) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const result = await db.transaction(async tx => {
    const fail = (code: string) => ({
      success: false as const,
      error: { code },
    });
    const source = await tx.query.matchSessions.findFirst({
      columns: { teamId: true },
      where: eq(matchSessions.id, eventId),
    });
    if (!source) return fail("EVENT_NOT_FOUND");
    await lockTeamForWrite(tx, source.teamId);
    if (!(await can(authUser.id, source.teamId, "events.manage", tx)))
      return fail("FORBIDDEN");
    if (await isTeamArchived(source.teamId, tx)) return fail("TEAM_ARCHIVED");
    // A confirmation takes this lock too, so no debt can appear meanwhile.
    const [event] = await tx
      .select()
      .from(matchSessions)
      .where(eq(matchSessions.id, eventId))
      .for("update");
    if (!event) return fail("EVENT_NOT_FOUND");
    if (event.status === "completed") return fail("EVENT_CLOSED");
    if (await eventHasPayments(tx, eventId)) return fail("EVENT_HAS_PAYMENTS");

    const expected =
      hasEventEnded(event) || toEventStatus(event.status) === "cancelled"
        ? []
        : await eventChangeRecipients(tx, eventId, authUser.id);
    await tx.delete(matchSessions).where(eq(matchSessions.id, eventId));

    const notices = await Promise.all(
      expected.flatMap(({ userId, locale }) =>
        userId
          ? [
              callupText(locale, "cancelled", event).then(text => ({
                userId,
                type: "event_cancelled",
                title: text.title,
                message: `${text.message} ${text.details}`,
                metadata: {
                  eventId,
                  teamId: event.teamId,
                  params: eventNotificationParams(event),
                },
              })),
            ]
          : [],
      ),
    );
    if (notices.length) await tx.insert(notifications).values(notices);
    return { success: true as const, event, expected };
  });
  if (!result.success) return result;

  if (result.expected.length)
    scheduleDeletionEmails(result.event, result.expected);
  revalidatePath("/arena/events");
  return { success: true as const };
}
