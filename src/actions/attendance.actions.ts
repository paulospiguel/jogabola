"use server";

import { and, asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/db/client";
import {
  claimEventInvitation,
  currentEventAttendance,
  removeDuplicateInvitations,
} from "@/db/queries/event-invitations";
import { reserveEventPlace } from "@/db/queries/event-reservations";
import { queryEventByIdOrSlug } from "@/db/queries/events";
import {
  attendance,
  fines,
  matchReservations,
  matchSessions,
  payments,
  playerRatings,
  players,
  profile,
  teamMembers,
  teamStaff,
  teams,
  user,
} from "@/db/schema";
import { getAuthUser, withAuthAction } from "@/lib/action-helpers";
import { trackServerEvent } from "@/lib/analytics-server";
import {
  isParticipantTeamMember,
  sortByTeamMemberFirst,
  type TeamMembershipLookup,
} from "@/lib/attendance-sorting";
import { auth } from "@/lib/auth";
import {
  type CapacityExecutor,
  resolveAttendanceStatusForCapacity,
  resolveEffectiveCapacity,
} from "@/lib/event-capacity";
import { userBelongsToTeamRoster } from "@/lib/event-roster-access";
import { hasEventEnded, lateCancellationFine } from "@/lib/event-time";
import { hasPendingFines } from "@/lib/fines";
import {
  isReviewPaymentStatus,
  isSettledPaymentStatus,
  isTerminalPaymentStatus,
  paymentStatusPriority,
} from "@/lib/payment-status";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { classifyErrorSafely } from "@/lib/safe-error";
import {
  accessCan,
  can,
  canViewTeam,
  getTeamAccess,
  isTeamArchived,
} from "@/lib/team-authz";
import { upsertAttendanceSchema } from "@/schemas/attendance.schema";

function isCancelledEventStatus(status: string | null | undefined) {
  return status === "cancelled" || status === "canceled";
}

export const upsertAttendance = withAuthAction(
  upsertAttendanceSchema,
  async (currentUser, data) => {
    const event = await db.query.matchSessions.findFirst({
      columns: {
        teamId: true,
        status: true,
        rosterOnly: true,
        startsAt: true,
        endsAt: true,
      },
      where: eq(matchSessions.id, data.matchSessionId),
    });
    if (!event) {
      return { success: false, error: { code: "EVENT_NOT_FOUND" } };
    }
    if (await isTeamArchived(event.teamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }
    if (isCancelledEventStatus(event.status)) {
      return { success: false, error: { code: "EVENT_CANCELLED" } };
    }

    const isSelf = data.playerId === currentUser.id;
    const canManage = await can(
      currentUser.id,
      event.teamId,
      "attendance.manage",
    );
    if (!isSelf && !canManage) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    if (!canManage && event.rosterOnly) {
      const isRoster = await userBelongsToTeamRoster(
        event.teamId,
        currentUser.id,
      );
      if (!isRoster) {
        return { success: false, error: { code: "EVENT_ROSTER_ONLY" } };
      }
    }
    if (isSelf && hasEventEnded(event)) {
      // An outstanding invitation can still be declined. Never overwrite a historical place.
      if (data.status === "unavailable") {
        const [declined] = await db
          .update(attendance)
          .set({ status: data.status, note: data.note, updatedAt: new Date() })
          .where(
            and(
              eq(attendance.matchSessionId, data.matchSessionId),
              eq(attendance.playerId, currentUser.id),
              inArray(attendance.status, ["pending", "invited"]),
            ),
          )
          .returning();
        if (declined) return { success: true, data: declined };
      }
      return { success: false, error: { code: "EVENT_ENDED" } };
    }
    if (!canManage) {
      const attendanceQuery = (
        db.query as { attendance?: typeof db.query.attendance }
      ).attendance;
      const existing = attendanceQuery
        ? await attendanceQuery.findFirst({
            columns: { status: true },
            where: and(
              eq(attendance.matchSessionId, data.matchSessionId),
              eq(attendance.playerId, data.playerId),
            ),
          })
        : null;
      if (existing?.status === "confirmed" || existing?.status === "reserve") {
        return { success: false, error: { code: "USE_CANCEL_ATTENDANCE" } };
      }
    }
    const [row] = await db
      .insert(attendance)
      .values({ ...data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [attendance.matchSessionId, attendance.playerId],
        set: { status: data.status, note: data.note, updatedAt: new Date() },
      })
      .returning();
    return { success: true, data: row };
  },
);

async function loadEventTeamMembership(
  teamId: number,
): Promise<TeamMembershipLookup & { archived: boolean }> {
  const [teamRow, memberRows, staffRows, playerRows] = await Promise.all([
    db.query.teams.findFirst({
      columns: { ownerId: true, archivedAt: true },
      where: eq(teams.id, teamId),
    }),
    db
      .select({ playerId: teamMembers.playerId })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, teamId)),
    db
      .select({ userId: teamStaff.userId })
      .from(teamStaff)
      .where(eq(teamStaff.teamId, teamId)),
    db
      .select({ email: players.email })
      .from(players)
      .where(eq(players.teamId, teamId)),
  ]);

  return {
    archived: Boolean(teamRow?.archivedAt),
    ownerId: teamRow?.ownerId ?? null,
    staffIds: new Set(staffRows.map(row => row.userId)),
    memberIds: new Set(memberRows.map(row => row.playerId)),
    rosterEmails: new Set(
      playerRows
        .map(row => row.email?.trim().toLowerCase())
        .filter((email): email is string => Boolean(email)),
    ),
  };
}

export async function getEventAttendanceWithUsers(eventId: number) {
  const userAuth = await getAuthUser();
  if (!userAuth) return { success: false as const, error: "UNAUTHORIZED" };

  const event = await db.query.matchSessions.findFirst({
    columns: {
      id: true,
      teamId: true,
      title: true,
      slug: true,
      startsAt: true,
      endsAt: true,
      status: true,
      capacity: true,
      priceCents: true,
      currency: true,
    },
    where: eq(matchSessions.id, eventId),
  });
  if (!event) {
    return { success: false as const, error: "EVENT_NOT_FOUND" };
  }

  const hasAccess =
    (await canViewTeam(userAuth.id, event.teamId)) ||
    (await userBelongsToTeamRoster(event.teamId, userAuth.id));
  if (!hasAccess) {
    return { success: false as const, error: "FORBIDDEN" };
  }

  const [records, membership] = await Promise.all([
    db
      .select({
        id: attendance.id,
        status: attendance.status,
        position: playerRatings.primaryPosition,
        teamPosition: teamMembers.position,
        customFields: profile.customFields,
        guestName: attendance.guestName,
        guestEmail: attendance.guestEmail,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          emailVerified: user.emailVerified,
        },
        paymentStatus: payments.status,
        paymentMethod: payments.method,
      })
      .from(attendance)
      .leftJoin(user, eq(attendance.playerId, user.id))
      .leftJoin(profile, eq(profile.userId, user.id))
      .leftJoin(playerRatings, eq(playerRatings.userId, user.id))
      .leftJoin(
        teamMembers,
        and(
          eq(teamMembers.teamId, event.teamId),
          eq(teamMembers.playerId, user.id),
        ),
      )
      .leftJoin(
        matchReservations,
        and(
          eq(matchReservations.matchSessionId, eventId),
          eq(matchReservations.playerId, attendance.playerId),
        ),
      )
      .leftJoin(payments, eq(payments.matchReservationId, matchReservations.id))
      .where(currentEventAttendance(eventId))
      .orderBy(asc(attendance.createdAt), asc(attendance.id)),
    loadEventTeamMembership(event.teamId),
  ]);

  const staffViewer =
    membership.ownerId === userAuth.id || membership.staffIds.has(userAuth.id);
  const access =
    staffViewer &&
    !membership.archived &&
    !isCancelledEventStatus(event.status) &&
    !hasEventEnded(event)
      ? await getTeamAccess(userAuth.id, event.teamId)
      : null;
  const management = access
    ? {
        canManage: accessCan(access, "attendance.manage"),
        canManagePayments: accessCan(access, "payments.manage"),
        reminder: accessCan(access, "communication.manage")
          ? { title: event.title, slug: event.slug }
          : null,
        capacity: resolveEffectiveCapacity(event.capacity),
        priceCents: event.priceCents,
        currency: event.currency ?? "EUR",
      }
    : null;
  const confirmed = [];
  const reserves = [];
  const pending = [];

  const uniqueRecords = new Map<number, (typeof records)[0]>();
  for (const r of records) {
    const existing = uniqueRecords.get(r.id);
    if (!existing) {
      uniqueRecords.set(r.id, r);
    } else if (
      paymentStatusPriority(r.paymentStatus) >
      paymentStatusPriority(existing.paymentStatus)
    ) {
      uniqueRecords.set(r.id, r);
    }
  }

  for (const r of uniqueRecords.values()) {
    const name = r.guestName || r.user?.name || "Desconhecido";
    const role = r.user?.id ? "player" : "guest";
    const id = r.user?.id || `guest-${r.id}`;
    const participantUserId = r.user?.id;
    const isTeamOwner = Boolean(
      participantUserId && membership.ownerId === participantUserId,
    );
    const isTeamStaff = Boolean(
      participantUserId && membership.staffIds.has(participantUserId),
    );
    const isTeamMember = isParticipantTeamMember(
      { userId: participantUserId, email: r.guestEmail ?? r.user?.email },
      membership,
    );

    const showPayment = staffViewer || participantUserId === userAuth.id;
    const participant = {
      id,
      name,
      role,
      status: r.status,
      image: r.user?.image ?? null,
      shirtNumber:
        extractAthleteProfileDetails(r.customFields).shirtNumber ?? null,
      position: r.teamPosition ?? r.position ?? null,
      verified: r.user?.emailVerified ?? false,
      isTeamOwner,
      isTeamStaff,
      isTeamMember,
      paymentStatus: showPayment ? (r.paymentStatus ?? null) : null,
      paymentMethod: showPayment ? (r.paymentMethod ?? null) : null,
    };

    if (r.status === "confirmed") {
      confirmed.push(participant);
    } else if (r.status === "reserve") {
      reserves.push(participant);
    } else {
      pending.push(participant);
    }
  }

  return {
    success: true as const,
    data: {
      management,
      confirmed: sortByTeamMemberFirst(confirmed),
      reserves: sortByTeamMemberFirst(reserves),
      pending: sortByTeamMemberFirst(pending),
    },
  };
}

export interface EventRosterEntry {
  id: string;
  name: string;
  pos: string;
  status: "PAID" | "REVIEW" | "PENDING" | "RESERVE" | null;
  verified: boolean;
  isTeamOwner: boolean;
  isTeamStaff: boolean;
  isTeamMember: boolean;
  star: boolean;
}

function mapPaymentToEventStatus(
  paymentStatus: string | null,
): "PAID" | "REVIEW" | "PENDING" {
  if (isSettledPaymentStatus(paymentStatus)) return "PAID";
  if (isReviewPaymentStatus(paymentStatus)) return "REVIEW";
  return "PENDING";
}

/** Roster for the event-detail roster tab: main (confirmed) + reserves, with
 * position (from team membership) and payment-derived status. Real data. */
export async function getEventRoster(eventId: number) {
  const userAuth = await getAuthUser();
  if (!userAuth) return { success: false as const, error: "UNAUTHORIZED" };

  const event = await db.query.matchSessions.findFirst({
    columns: { id: true, teamId: true },
    where: eq(matchSessions.id, eventId),
  });
  if (!event) {
    return { success: false as const, error: "EVENT_NOT_FOUND" };
  }

  const hasAccess =
    (await canViewTeam(userAuth.id, event.teamId)) ||
    (await userBelongsToTeamRoster(event.teamId, userAuth.id));
  if (!hasAccess) {
    return { success: false as const, error: "FORBIDDEN" };
  }

  const [records, membership] = await Promise.all([
    db
      .select({
        attendanceId: attendance.id,
        attendanceStatus: attendance.status,
        guestName: attendance.guestName,
        guestEmail: attendance.guestEmail,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        verified: user.emailVerified,
        position: players.position,
        paymentStatus: payments.status,
      })
      .from(attendance)
      .leftJoin(user, eq(attendance.playerId, user.id))
      .leftJoin(players, eq(players.userId, attendance.playerId))
      .leftJoin(
        matchReservations,
        and(
          eq(matchReservations.matchSessionId, eventId),
          eq(matchReservations.playerId, attendance.playerId),
        ),
      )
      .leftJoin(payments, eq(payments.matchReservationId, matchReservations.id))
      .where(eq(attendance.matchSessionId, eventId))
      .orderBy(asc(attendance.createdAt), asc(attendance.id)),
    loadEventTeamMembership(event.teamId),
  ]);

  const main: EventRosterEntry[] = [];
  const reserves: EventRosterEntry[] = [];

  const uniqueRecords = new Map<number, (typeof records)[0]>();
  for (const r of records) {
    const existing = uniqueRecords.get(r.attendanceId);
    if (!existing) {
      uniqueRecords.set(r.attendanceId, r);
    } else if (
      paymentStatusPriority(r.paymentStatus) >
      paymentStatusPriority(existing.paymentStatus)
    ) {
      uniqueRecords.set(r.attendanceId, r);
    }
  }

  for (const r of uniqueRecords.values()) {
    const isTeamOwner = Boolean(r.userId && membership.ownerId === r.userId);
    const isTeamStaff = Boolean(r.userId && membership.staffIds.has(r.userId));
    const isTeamMember = isParticipantTeamMember(
      { userId: r.userId, email: r.guestEmail ?? r.userEmail },
      membership,
    );

    const entry: EventRosterEntry = {
      id: r.userId || `guest-${r.attendanceId}`,
      name: r.guestName || r.userName || "Desconhecido",
      pos: r.position || "—",
      status:
        r.attendanceStatus === "reserve"
          ? "RESERVE"
          : r.paymentStatus &&
              (r.userId === userAuth.id ||
                membership.ownerId === userAuth.id ||
                membership.staffIds.has(userAuth.id))
            ? mapPaymentToEventStatus(r.paymentStatus)
            : null,
      verified: r.verified ?? false,
      isTeamOwner,
      isTeamStaff,
      isTeamMember,
      star: false,
    };

    if (r.attendanceStatus === "reserve") {
      reserves.push(entry);
    } else if (r.attendanceStatus === "confirmed") {
      main.push(entry);
    }
  }

  return {
    success: true as const,
    data: {
      main: sortByTeamMemberFirst(main),
      reserves: sortByTeamMemberFirst(reserves),
    },
  };
}

export async function confirmUserAttendance(eventId: number) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false as const, error: "UNAUTHORIZED" };
  }

  const userId = session.user.id;

  try {
    const event = await db.query.matchSessions.findFirst({
      columns: {
        rosterOnly: true,
        status: true,
        teamId: true,
        startsAt: true,
        endsAt: true,
        rosterPriorityHours: true,
        capacity: true,
      },
      where: eq(matchSessions.id, eventId),
    });

    if (!event) {
      return { success: false as const, error: "EVENT_NOT_FOUND" };
    }

    if (hasEventEnded(event)) {
      return { success: false as const, error: "EVENT_ENDED" };
    }

    if (await isTeamArchived(event.teamId)) {
      return { success: false as const, error: "TEAM_ARCHIVED" };
    }

    if (isCancelledEventStatus(event.status)) {
      return { success: false as const, error: "EVENT_CANCELLED" };
    }

    const isRoster = await userBelongsToTeamRoster(event.teamId, userId);

    if (event.rosterOnly && !isRoster) {
      return { success: false as const, error: "EVENT_ROSTER_ONLY" };
    }

    if ((event.rosterPriorityHours ?? 0) > 0 && !isRoster) {
      const startsAt = new Date(event.startsAt ?? 0);
      const priorityDeadline = new Date(
        startsAt.getTime() - (event.rosterPriorityHours ?? 0) * 60 * 60 * 1000,
      );

      if (new Date() < priorityDeadline) {
        return { success: false as const, error: "EVENT_ROSTER_PRIORITY" };
      }
    }

    const isBlocked = await hasPendingFines(userId);
    if (isBlocked) {
      return { success: false as const, error: "EVENT_HAS_FINES" };
    }

    const { assignedStatus, reservation } = await db.transaction(async tx => {
      const assignedStatus = await resolveAttendanceStatusForCapacity(
        tx,
        eventId,
        userId,
        event.capacity,
      );

      await claimEventInvitation(tx, eventId, userId);
      await tx
        .insert(attendance)
        .values({
          matchSessionId: eventId,
          playerId: userId,
          status: assignedStatus,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [attendance.matchSessionId, attendance.playerId],
          set: { status: assignedStatus, updatedAt: new Date() },
        });

      const reservation = await reserveEventPlace(tx, eventId, userId);
      return { assignedStatus, reservation };
    });

    await trackServerEvent(userId, "attendance_confirmed", {
      event_id: eventId,
    });

    revalidatePath(`/event/${eventId}`);
    revalidatePath(`/arena/events/${eventId}`);
    return {
      success: true as const,
      ...reservation,
      status: assignedStatus,
    };
  } catch (error) {
    console.error(
      "attendance:confirmUserAttendance failed",
      classifyErrorSafely(error),
    );
    return { success: false as const, error: "CONFIRM_ATTENDANCE_FAILED" };
  }
}

export async function cancelUserAttendance(eventId: number) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false as const, error: "UNAUTHORIZED" };
  }

  const userId = session.user.id;

  try {
    const txResult = await db.transaction(async tx => {
      const event = await tx.query.matchSessions.findFirst({
        columns: {
          teamId: true,
          startsAt: true,
          endsAt: true,
          priceCents: true,
          currency: true,
        },
        where: eq(matchSessions.id, eventId),
      });

      if (!event) {
        return { error: "EVENT_NOT_FOUND" as const };
      }

      // Reuse the transaction connection even when the pool has a single slot.
      if (await isTeamArchived(event.teamId, tx)) {
        return { error: "TEAM_ARCHIVED" as const };
      }

      if (hasEventEnded(event)) {
        return { error: "EVENT_ENDED" as const };
      }

      const deleted = await tx
        .delete(attendance)
        .where(
          and(
            eq(attendance.matchSessionId, eventId),
            eq(attendance.playerId, userId),
            inArray(attendance.status, ["confirmed", "reserve"]),
          ),
        )
        .returning({
          id: attendance.id,
          status: attendance.status,
          guestEmail: attendance.guestEmail,
        });

      if (deleted.length === 0) {
        return { earlyReturn: true as const };
      }

      await removeDuplicateInvitations(
        tx,
        eventId,
        userId,
        deleted[0].guestEmail,
      );
      const fine = lateCancellationFine(
        event.startsAt,
        deleted[0].status,
        event.priceCents,
      );
      if (fine !== null) {
        const [existingFine] = await tx
          .select({ id: fines.id })
          .from(fines)
          .where(
            and(
              eq(fines.playerId, userId),
              eq(fines.matchSessionId, eventId),
              eq(fines.reason, "late_cancellation"),
            ),
          )
          .limit(1);

        if (!existingFine) {
          await tx.insert(fines).values({
            playerId: userId,
            matchSessionId: eventId,
            amountCents: fine,
            currency: event.currency ?? "EUR",
            reason: "late_cancellation",
            status: "pending",
          });
        }
      }

      await releaseUnpaidReservation(tx, eventId, userId);

      return { earlyReturn: false as const, isLateCancellation: fine !== null };
    });

    if ("error" in txResult && txResult.error) {
      return { success: false as const, error: txResult.error };
    }

    if (txResult.earlyReturn) {
      return { success: true as const };
    }

    await trackServerEvent(userId, "attendance_cancelled", {
      event_id: eventId,
      is_late_cancellation: txResult.isLateCancellation,
    });

    revalidatePath(`/event/${eventId}`);
    revalidatePath(`/arena/events/${eventId}`);
    return { success: true as const };
  } catch (error) {
    console.error(
      "attendance:cancelUserAttendance failed",
      classifyErrorSafely(error),
    );
    return { success: false as const, error: "CANCEL_ATTENDANCE_FAILED" };
  }
}

export interface PublicEventAvailability {
  eventId: number;
  confirmedCount: number;
  reserveCount: number;
  pendingCount: number;
  capacity: number;
  isFull: boolean;
  status: string;
  rosterOnly: boolean;
}

/**
 * Public aggregate availability for an event (no participant PII).
 * Roster-only events are hidden from unauthenticated callers and non-members.
 */
export async function getPublicEventAvailability(
  eventIdOrSlug: number | string,
) {
  const event = await queryEventByIdOrSlug(eventIdOrSlug);
  if (!event) {
    return { success: false as const, error: "EVENT_NOT_FOUND" };
  }

  if (event.rosterOnly) {
    const userAuth = await getAuthUser();
    if (!userAuth) {
      return { success: false as const, error: "EVENT_NOT_FOUND" };
    }
    const hasAccess =
      (await canViewTeam(userAuth.id, event.teamId)) ||
      (await userBelongsToTeamRoster(event.teamId, userAuth.id));
    if (!hasAccess) {
      return { success: false as const, error: "EVENT_NOT_FOUND" };
    }
  }

  const rows = await db
    .select({ status: attendance.status })
    .from(attendance)
    .where(currentEventAttendance(event.id));

  let confirmedCount = 0;
  let reserveCount = 0;
  let pendingCount = 0;

  for (const row of rows) {
    if (row.status === "confirmed") {
      confirmedCount += 1;
    } else if (row.status === "reserve") {
      reserveCount += 1;
    } else if (row.status === "pending") {
      pendingCount += 1;
    }
  }

  const capacity =
    event.capacity != null && event.capacity > 0 ? event.capacity : 14;

  return {
    success: true as const,
    data: {
      eventId: event.id,
      confirmedCount,
      reserveCount,
      pendingCount,
      capacity,
      isFull: confirmedCount >= capacity,
      status: event.status,
      rosterOnly: event.rosterOnly ?? false,
    } satisfies PublicEventAvailability,
  };
}

export async function getUserEventAttendanceStatus(
  eventId: number,
  userId: string,
) {
  const userAuth = await getAuthUser();
  if (!userAuth) return null;

  if (!userId) return null;

  if (userId !== userAuth.id) {
    const event = await db.query.matchSessions.findFirst({
      columns: { teamId: true },
      where: eq(matchSessions.id, eventId),
    });
    if (!event || !(await canViewTeam(userAuth.id, event.teamId))) {
      return null;
    }
  }

  const record = await db.query.attendance.findFirst({
    where: and(
      eq(attendance.matchSessionId, eventId),
      eq(attendance.playerId, userId),
    ),
  });

  return record?.status ?? null;
}

export async function getPlayerHistory(playerId: string, teamId: number) {
  const userAuth = await getAuthUser();
  if (!userAuth) return { success: false as const, error: "UNAUTHORIZED" };

  const hasAccess = await canViewTeam(userAuth.id, teamId);
  if (!hasAccess) {
    return { success: false as const, error: "FORBIDDEN" };
  }

  try {
    const [registeredUser] = await db
      .select({ id: teamMembers.playerId })
      .from(teamMembers)
      .where(
        and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, playerId)),
      )
      .limit(1);
    const guestPlayer = registeredUser
      ? null
      : await db.query.players.findFirst({
          columns: { email: true },
          where: and(
            eq(players.id, playerId),
            eq(players.teamId, teamId),
            isNull(players.userId),
          ),
        });
    const playerEmail = guestPlayer?.email;
    if (!registeredUser && !playerEmail)
      return { success: false as const, error: "Player not found" };

    const history = await db
      .select({
        id: matchSessions.id,
        title: matchSessions.title,
        startsAt: matchSessions.startsAt,
        status: attendance.status,
        eventStatus: matchSessions.status,
      })
      .from(attendance)
      .innerJoin(matchSessions, eq(attendance.matchSessionId, matchSessions.id))
      .where(
        and(
          eq(matchSessions.teamId, teamId),
          registeredUser
            ? eq(attendance.playerId, registeredUser.id)
            : eq(attendance.guestEmail, playerEmail ?? ""),
        ),
      )
      .orderBy(desc(matchSessions.startsAt));

    return {
      success: true as const,
      data: history.map(({ eventStatus, ...h }) => ({
        ...h,
        status:
          eventStatus === "cancelled" || eventStatus === "canceled"
            ? "cancelled"
            : h.status,
      })),
    };
  } catch (error) {
    console.error("Error fetching player history:", error);
    return { success: false as const, error: "Failed to fetch history" };
  }
}

async function releaseUnpaidReservation(
  tx: CapacityExecutor,
  eventId: number,
  userId: string,
) {
  const [reservation] = await tx
    .select({ id: matchReservations.id })
    .from(matchReservations)
    .where(
      and(
        eq(matchReservations.matchSessionId, eventId),
        eq(matchReservations.playerId, userId),
      ),
    )
    .limit(1)
    .for("update");

  if (reservation) {
    const linkedPayments = await tx
      .select({ id: payments.id, status: payments.status })
      .from(payments)
      .where(eq(payments.matchReservationId, reservation.id))
      .for("update");

    const hasProtectedPayment = linkedPayments.some(
      existingPayment =>
        isTerminalPaymentStatus(existingPayment.status) ||
        isReviewPaymentStatus(existingPayment.status),
    );

    if (!hasProtectedPayment) {
      await tx
        .update(matchReservations)
        .set({
          status: "cancelled",
          guestAccessToken: null,
          updatedAt: new Date(),
        })
        .where(eq(matchReservations.id, reservation.id));
    }
  }
}

type ParticipantChange =
  | { action: "move"; status: "confirmed" | "reserve" }
  | { action: "remove"; expectedStatus?: string }
  | { action: "block"; amountCents?: number };

async function changeParticipant(
  eventId: number,
  target: string,
  change: ParticipantChange,
) {
  const authUser = await getAuthUser();
  if (!authUser) return { success: false as const, error: "UNAUTHORIZED" };
  if (!Number.isSafeInteger(eventId) || typeof target !== "string" || !target)
    return { success: false as const, error: "INVALID_TARGET" };
  const guest = target.startsWith("guest-");
  const guestId = Number(target.slice(6));
  if (
    guest &&
    (!/^guest-[1-9]\d*$/.test(target) || !Number.isSafeInteger(guestId))
  )
    return { success: false as const, error: "INVALID_TARGET" };
  try {
    const source = await db.query.matchSessions.findFirst({
      columns: { teamId: true },
      where: eq(matchSessions.id, eventId),
    });
    if (!source) return { success: false as const, error: "EVENT_NOT_FOUND" };
    if (!(await can(authUser.id, source.teamId, "attendance.manage")))
      return {
        success: false as const,
        error: "Sem permissão para gerir este evento",
      };
    const result = await db.transaction(async tx => {
      const [event] = await tx
        .select()
        .from(matchSessions)
        .where(
          and(
            eq(matchSessions.id, eventId),
            eq(matchSessions.teamId, source.teamId),
          ),
        )
        .for("update");
      if (
        !event ||
        isCancelledEventStatus(event.status) ||
        hasEventEnded(event) ||
        (await isTeamArchived(event.teamId, tx))
      )
        return { success: false as const, error: "EVENT_CLOSED" };
      const access = await getTeamAccess(authUser.id, event.teamId, tx);
      if (!accessCan(access, "attendance.manage"))
        return { success: false as const, error: "FORBIDDEN" };
      const scope = and(
        eq(attendance.matchSessionId, eventId),
        guest
          ? and(eq(attendance.id, guestId), isNull(attendance.playerId))
          : eq(attendance.playerId, target),
        inArray(attendance.status, ["confirmed", "reserve"]),
      );
      const [participant] = await tx
        .select({
          id: attendance.id,
          status: attendance.status,
          playerId: attendance.playerId,
          guestEmail: attendance.guestEmail,
        })
        .from(attendance)
        .where(scope)
        .for("update");
      if (!participant)
        return { success: false as const, error: "PARTICIPANT_CHANGED" };
      const row = and(scope, eq(attendance.id, participant.id));
      if (change.action === "move") {
        if (participant.status === change.status)
          return { success: true as const };
        if (change.status === "confirmed") {
          const [places] = await tx
            .select({ value: count() })
            .from(attendance)
            .where(
              and(
                eq(attendance.matchSessionId, eventId),
                eq(attendance.status, "confirmed"),
              ),
            );
          if (places.value >= resolveEffectiveCapacity(event.capacity))
            return { success: false as const, error: "EVENT_FULL" };
        }
        await tx
          .update(attendance)
          .set({ status: change.status, updatedAt: new Date() })
          .where(row);
      } else {
        if (change.action === "block") {
          const amount = event.priceCents;
          if (
            !participant.playerId ||
            participant.status !== "confirmed" ||
            !accessCan(access, "payments.manage") ||
            !amount ||
            amount <= 0 ||
            change.amountCents !== amount
          )
            return { success: false as const, error: "FORBIDDEN" };
          const [account] = await tx
            .select({ verified: user.emailVerified })
            .from(user)
            .where(eq(user.id, participant.playerId))
            .for("share");
          if (!account?.verified)
            return { success: false as const, error: "FORBIDDEN" };
          const [prior] = await tx
            .select({ id: fines.id })
            .from(fines)
            .where(
              and(
                eq(fines.matchSessionId, eventId),
                eq(fines.playerId, participant.playerId),
                eq(fines.reason, "manager_blocked"),
              ),
            )
            .limit(1);
          if (prior)
            return { success: false as const, error: "PARTICIPANT_CHANGED" };
          await tx.insert(fines).values({
            playerId: participant.playerId,
            matchSessionId: eventId,
            amountCents: amount,
            currency: event.currency ?? "EUR",
            reason: "manager_blocked",
            status: "pending",
          });
          await tx
            .update(attendance)
            .set({ status: "refused", updatedAt: new Date() })
            .where(row);
        } else {
          if (
            change.expectedStatus &&
            change.expectedStatus !== participant.status
          )
            return { success: false as const, error: "PARTICIPANT_CHANGED" };
          await tx.delete(attendance).where(row);
          if (participant.playerId)
            await removeDuplicateInvitations(
              tx,
              eventId,
              participant.playerId,
              participant.guestEmail,
            );
        }
        if (participant.playerId)
          await releaseUnpaidReservation(tx, eventId, participant.playerId);
      }
      return { success: true as const };
    });
    if (result.success) {
      revalidatePath(`/event/${eventId}`);
      revalidatePath(`/arena/events/${eventId}`);
      revalidatePath("/arena/events");
    }
    return result;
  } catch (error) {
    console.error(
      "attendance:changeParticipant failed",
      classifyErrorSafely(error),
    );
    return { success: false as const, error: "PARTICIPANT_CHANGE_FAILED" };
  }
}

export async function managerUpdateParticipantStatus(
  eventId: number,
  targetUserId: string,
  newStatus: string,
) {
  if (newStatus !== "confirmed" && newStatus !== "reserve")
    return { success: false as const, error: "INVALID_STATUS" };
  return changeParticipant(eventId, targetUserId, {
    action: "move",
    status: newStatus,
  });
}

export async function managerRemoveParticipant(
  eventId: number,
  targetUserId: string,
  expectedStatus?: string,
) {
  return changeParticipant(eventId, targetUserId, {
    action: "remove",
    expectedStatus,
  });
}

export async function managerBlockParticipant(
  eventId: number,
  targetUserId: string,
  amountCents?: number,
) {
  return changeParticipant(eventId, targetUserId, {
    action: "block",
    amountCents,
  });
}
