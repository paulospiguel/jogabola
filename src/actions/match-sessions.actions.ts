"use server";

import { and, desc, eq, gte, inArray, lt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { PAYMENT_STATUS, type PaymentStatus } from "@/constants/payments";
import { db } from "@/db/client";
import { queryEventByIdOrSlug, queryEvents } from "@/db/queries/events";
import {
  type CreateMatchSessionInput,
  createMatchSessionsWithPayout,
  type UpdateMatchSessionInput,
  updateMatchSessionWithPayout,
} from "@/db/queries/match-sessions";
import {
  attendance,
  matchReservations,
  matchSessions,
  notifications,
  payments,
  user,
} from "@/db/schema";
import { getAuthUser } from "@/lib/action-helpers";
import { trackServerEvent } from "@/lib/analytics-server";
import { userBelongsToTeamRoster } from "@/lib/event-roster-access";
import { hasEventCapacity } from "@/lib/plan-usage";
import { can, canViewTeam, isTeamArchived } from "@/lib/team-authz";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import type { EventStatus } from "@/types/events";

function toEventStatus(status: string): EventStatus {
  if (status === "confirmed" || status === "completed") return "confirmed";
  if (status === "cancelled" || status === "canceled") return "cancelled";
  return "scheduled";
}

export async function createEvent(input: CreateMatchSessionInput) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const t = await getTranslations("arenaCreateTeam");
  const result = await createMatchSessionsWithPayout(db, {
    userId: authUser.id,
    preferredTeamId: authUser.teamId,
    defaultTeamName: t("defaultTeamName"),
    input,
    checkCapacity: hasEventCapacity,
  });

  if (!result.success) {
    return result;
  }

  const { event, events } = result.data;

  await trackServerEvent(authUser.id, "event_created", {
    event_id: event.id,
    event_type: input.type,
    payment_required: input.paymentRequired ?? false,
    roster_only: input.rosterOnly ?? false,
    price_cents: input.priceCents ?? 0,
    is_recurring: Boolean(input.recurrenceFrequency),
    occurrence_count: events.length,
  });

  revalidatePath("/arena/events");
  for (const createdEvent of events) {
    revalidatePath(`/event/${createdEvent.id}`);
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

  const result = await updateMatchSessionWithPayout(db, {
    userId: authUser.id,
    eventId,
    input,
  });

  if (!result.success) {
    return result;
  }

  revalidatePath("/arena/events");
  revalidatePath(`/arena/events/${eventId}`);
  return { success: true as const, data: toEventView(result.data) };
}

export async function getEvent(eventId: number | string) {
  const eventData = await queryEventByIdOrSlug(eventId);
  if (!eventData) {
    return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
  }
  if (eventData.rosterOnly) {
    const authUser = await getAuthUser();
    if (!authUser) {
      return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
    }
    const hasAccess =
      (await canViewTeam(authUser.id, eventData.teamId)) ||
      (await userBelongsToTeamRoster(eventData.teamId, authUser.id));
    if (!hasAccess) {
      return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
    }
  }
  return { success: true as const, data: toEventView(eventData) };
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
      status: toEventStatus(event.status),
    })),
  };
}

export async function getEvents(options?: {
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
    limit,
    upcomingOnly,
    teamId: resolvedTeamId,
  });
  return { success: true as const, data: events.map(toEventView) };
}

export async function getLastEventSquad(teamId: number) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const canAccess = await canViewTeam(authUser.id, teamId);
  if (!canAccess) {
    return { success: false as const, error: { code: "TEAM_NOT_FOUND" } };
  }

  const lastEvent = await db.query.matchSessions.findFirst({
    where: eq(matchSessions.teamId, teamId),
    orderBy: desc(matchSessions.startsAt),
  });

  if (!lastEvent) {
    return { success: true as const, data: [] };
  }

  const participants = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      isVerified: user.emailVerified,
      guestName: attendance.guestName,
      guestEmail: attendance.guestEmail,
    })
    .from(attendance)
    .leftJoin(user, eq(attendance.playerId, user.id))
    .where(
      and(
        eq(attendance.matchSessionId, lastEvent.id),
        eq(attendance.status, "confirmed"),
      ),
    );

  return {
    success: true as const,
    data: participants.map(p => ({
      id: p.id ?? "",
      name: p.guestName || p.name || "",
      email: p.guestEmail || p.email || "",
      isVerified: !!p.id && p.isVerified,
    })),
  };
}

function toEventView(event: typeof matchSessions.$inferSelect) {
  return {
    id: event.id,
    slug: event.slug,
    teamId: event.teamId,
    title: event.title,
    description: null,
    type: event.title.toLowerCase().includes("treino")
      ? ("training" as const)
      : event.title.toLowerCase().includes("desafio")
        ? ("challenge" as const)
        : ("game" as const),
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
    currentParticipants: "0",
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
    images: [] as string[],
    status: toEventStatus(event.status),
    recurrence: event.recurrence,
    recurrenceGroupId: event.recurrenceGroupId,
    transferRequiresProof: event.transferRequiresProof,
    createdAt: event.createdAt ?? new Date(),
    updatedAt: event.updatedAt ?? new Date(),
  };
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

  // Find any payments associated with match reservations for this event
  const eventPayments = await db
    .select({ status: payments.status, amountCents: payments.amountCents })
    .from(payments)
    .innerJoin(
      matchReservations,
      eq(payments.matchReservationId, matchReservations.id),
    )
    .where(eq(matchReservations.matchSessionId, eventId));

  // If there's any payment that isn't failed/rejected and has an amount > 0, it has payments.
  const paidStatuses: PaymentStatus[] = [
    PAYMENT_STATUS.PAID,
    PAYMENT_STATUS.PAID_UNVERIFIED,
    PAYMENT_STATUS.APPROVED,
    PAYMENT_STATUS.REVIEW_REQUIRED,
    PAYMENT_STATUS.PENDING, // Even pending means someone initiated payment
  ];

  const hasPayments = eventPayments.some(
    p => p.amountCents > 0 && (paidStatuses as string[]).includes(p.status),
  );

  return { success: true as const, data: { hasPayments } };
}

export async function deleteEvent(eventId: number) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const existingEvent = await db.query.matchSessions.findFirst({
    where: eq(matchSessions.id, eventId),
  });

  if (!existingEvent) {
    return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
  }

  const canAccessTeam = await can(
    authUser.id,
    existingEvent.teamId,
    "events.manage",
  );
  if (!canAccessTeam) {
    return { success: false as const, error: { code: "FORBIDDEN" } };
  }
  if (await isTeamArchived(existingEvent.teamId)) {
    return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
  }

  const deletableCheck = await checkEventDeletable(eventId);
  if (!deletableCheck.success || deletableCheck.data.hasPayments) {
    return { success: false as const, error: { code: "EVENT_HAS_PAYMENTS" } };
  }

  // Find confirmed players to notify
  const confirmedReservations = await db
    .select({ playerId: matchReservations.playerId })
    .from(matchReservations)
    .where(
      and(
        eq(matchReservations.matchSessionId, eventId),
        inArray(matchReservations.status, ["reserved_unpaid", "confirmed"]),
      ),
    );

  // Notify players
  if (confirmedReservations.length > 0) {
    const notificationsData = confirmedReservations.map(r => ({
      userId: r.playerId,
      type: "event_cancelled",
      title: "Evento Cancelado/Eliminado",
      message: `O evento "${existingEvent.title}" foi eliminado pelo organizador.`,
      metadata: { eventId, teamId: existingEvent.teamId },
    }));

    if (notificationsData.length > 0) {
      await db.insert(notifications).values(notificationsData);
    }
  }

  // Delete event
  await db.delete(matchSessions).where(eq(matchSessions.id, eventId));

  revalidatePath("/arena/events");
  return { success: true as const };
}
