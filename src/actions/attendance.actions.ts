"use server";

import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { db } from "@/db/client";
import {
  giveUpEventPlace,
  recordAttendanceResponse,
} from "@/db/queries/attendance-responses";
import {
  claimEventInvitation,
  currentEventAttendance,
  hasEventInvitation,
  removeDuplicateInvitations,
} from "@/db/queries/event-invitations";
import {
  releaseUnpaidReservation,
  reserveEventPlace,
} from "@/db/queries/event-reservations";
import {
  getWaitlistPosition,
  promoteEventWaitlist,
} from "@/db/queries/event-waitlist";
import { queryEventByIdOrSlug } from "@/db/queries/events";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import {
  attendance,
  attendanceResponses,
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
import { scheduleCallupEmails } from "@/lib/callup-email-delivery";
import {
  resolveAttendanceStatusForCapacity,
  resolveEffectiveCapacity,
} from "@/lib/event-capacity";
import { userBelongsToTeamRoster } from "@/lib/event-roster-access";
import { hasEventEnded, lateCancellationFine } from "@/lib/event-time";
import { isEnabled } from "@/lib/features";
import { hasPendingFines } from "@/lib/fines";
import {
  isReviewPaymentStatus,
  isSettledPaymentStatus,
  paymentStatusPriority,
} from "@/lib/payment-status";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { findGuestReservation } from "@/lib/reservation-access";
import { classifyErrorSafely } from "@/lib/safe-error";
import {
  canReadRosterOnlyEvents,
  canReadSharedEvent,
} from "@/lib/shared-event-access";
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

const isClosedEvent = (status: string) =>
  isCancelledEventStatus(status) || status === "completed";

function revalidateAttendance(eventId: number, shareToken: string) {
  revalidatePath(`/event/${shareToken}`);
  revalidatePath(`/arena/events/${eventId}`);
  revalidatePath("/arena/events");
  revalidatePath("/arena");
}

export const upsertAttendance = withAuthAction(
  upsertAttendanceSchema,
  async (
    currentUser,
    { matchSessionId, playerId, status, note, requireInvitation, shareToken },
  ) => {
    const isSelf = playerId === currentUser.id;
    const source = await db.query.matchSessions.findFirst({
      columns: { teamId: true },
      where: eq(matchSessions.id, matchSessionId),
    });
    if (!source) return { success: false, error: { code: "EVENT_NOT_FOUND" } };

    const result = await db.transaction(async tx => {
      if (!isSelf) await lockTeamForWrite(tx, source.teamId);
      const [event] = await tx
        .select()
        .from(matchSessions)
        .where(eq(matchSessions.id, matchSessionId))
        .for("update");
      if (!event)
        return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
      if (
        isSelf &&
        !(shareToken && shareToken === event.shareToken) &&
        !(await canViewTeam(currentUser.id, event.teamId, tx)) &&
        !(await hasEventInvitation(tx, event.id, playerId))
      )
        return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
      if (await isTeamArchived(event.teamId, tx))
        return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
      if (isClosedEvent(event.status))
        return { success: false as const, error: { code: "EVENT_CANCELLED" } };
      const canManage = await can(
        currentUser.id,
        event.teamId,
        "attendance.manage",
        tx,
      );
      if (!isSelf && !canManage)
        return { success: false as const, error: { code: "FORBIDDEN" } };
      if (
        !canManage &&
        event.rosterOnly &&
        !(await userBelongsToTeamRoster(event.teamId, currentUser.id, tx))
      )
        return {
          success: false as const,
          error: { code: "EVENT_ROSTER_ONLY" },
        };

      if (isSelf) await claimEventInvitation(tx, event.id, playerId);
      const previous = await tx.query.attendance.findFirst({
        where: and(
          eq(attendance.matchSessionId, event.id),
          eq(attendance.playerId, playerId),
        ),
      });
      if ((requireInvitation || !isSelf) && !previous)
        return { success: false as const, error: { code: "EVENT_NOT_FOUND" } };
      if (
        hasEventEnded(event) &&
        !(
          isSelf &&
          status === "unavailable" &&
          (previous?.status === "pending" || previous?.status === "invited")
        )
      )
        return { success: false as const, error: { code: "EVENT_ENDED" } };

      if (previous?.status === "confirmed" || previous?.status === "reserve")
        return {
          success: false as const,
          error: { code: "USE_CANCEL_ATTENDANCE" },
        };

      const [row] = await tx
        .insert(attendance)
        .values({
          matchSessionId,
          playerId,
          status,
          note,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [attendance.matchSessionId, attendance.playerId],
          set: { status, note, updatedAt: new Date() },
        })
        .returning();
      if (isSelf || previous?.status !== status) {
        await recordAttendanceResponse(tx, {
          eventId: event.id,
          attendanceId: row.id,
          playerId,
          actorId: currentUser.id,
          source: isSelf ? "self" : "staff",
          status,
        });
      }
      return {
        success: true as const,
        data: row,
        shareToken: event.shareToken,
      };
    });

    if (result.success) revalidateAttendance(matchSessionId, result.shareToken);
    return result;
  },
);

async function loadEventTeamMembership(
  teamId: number,
): Promise<TeamMembershipLookup & { archived: boolean; fineCents: number }> {
  const [teamRow, memberRows, staffRows, playerRows] = await Promise.all([
    db.query.teams.findFirst({
      columns: { ownerId: true, archivedAt: true, cancellationFineCents: true },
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
    fineCents: teamRow?.cancellationFineCents ?? 0,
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
      shareToken: true,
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
        waitlistedAt: attendance.waitlistedAt,
        createdAt: attendance.createdAt,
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
        paymentAmountCents: payments.amountCents,
        responseRecorder: sql<string | null>`(
          select case when response.source = 'staff' then actor.name end
          from ${attendanceResponses} response
          left join ${user} actor on actor.id = response.actor_id
          where response.attendance_id = ${attendance.id}
          order by response.id desc limit 1
        )`,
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
  const open = !isClosedEvent(event.status) && !hasEventEnded(event);
  // Money is often collected at the pitch, so payments outlive the kick-off.
  const access =
    staffViewer && !membership.archived && !isCancelledEventStatus(event.status)
      ? await getTeamAccess(userAuth.id, event.teamId)
      : null;
  const canRemind =
    open &&
    access &&
    (accessCan(access, "attendance.manage") ||
      accessCan(access, "communication.manage"));
  const owner =
    open && access && !canRemind && membership.ownerId
      ? await db.query.user.findFirst({
          columns: { name: true },
          where: eq(user.id, membership.ownerId),
        })
      : null;
  const management = access
    ? {
        canManage: open && accessCan(access, "attendance.manage"),
        canManagePayments: accessCan(access, "payments.manage"),
        reminder: canRemind
          ? { title: event.title, slug: event.shareToken }
          : null,
        ownerName: owner?.name ?? null,
        fineCents: isEnabled("fines") ? membership.fineCents : 0,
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

  const queue = [...uniqueRecords.values()]
    .filter(row => row.status === "reserve")
    .sort(
      (a, b) =>
        ((a.waitlistedAt ?? a.createdAt)?.getTime() ?? 0) -
          ((b.waitlistedAt ?? b.createdAt)?.getTime() ?? 0) || a.id - b.id,
    );
  const positions = new Map(queue.map((row, index) => [row.id, index + 1]));
  const t = await getTranslations("callupWorkflow");
  for (const r of uniqueRecords.values()) {
    const name = r.guestName || r.user?.name || t("unnamedAthlete");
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
      paymentAmountCents: showPayment ? (r.paymentAmountCents ?? null) : null,
      responseRecorder:
        staffViewer || participantUserId === userAuth.id
          ? r.responseRecorder
          : null,
      waitlistPosition: positions.get(r.id) ?? null,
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
      reserves: reserves.sort(
        (a, b) => (a.waitlistPosition ?? 0) - (b.waitlistPosition ?? 0),
      ),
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

  const t = await getTranslations("callupWorkflow");
  for (const r of uniqueRecords.values()) {
    const isTeamOwner = Boolean(r.userId && membership.ownerId === r.userId);
    const isTeamStaff = Boolean(r.userId && membership.staffIds.has(r.userId));
    const isTeamMember = isParticipantTeamMember(
      { userId: r.userId, email: r.guestEmail ?? r.userEmail },
      membership,
    );

    const entry: EventRosterEntry = {
      id: r.userId || `guest-${r.attendanceId}`,
      name: r.guestName || r.userName || t("unnamedAthlete"),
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

export async function confirmUserAttendance(
  eventId: number,
  options?: { requireInvitation?: boolean; shareToken?: string },
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false as const, error: "UNAUTHORIZED" };
  }
  if (!Number.isSafeInteger(eventId) || eventId <= 0)
    return { success: false as const, error: "EVENT_NOT_FOUND" };

  const userId = session.user.id;
  try {
    const result = await db.transaction(async tx => {
      const source = await tx.query.matchSessions.findFirst({
        columns: { teamId: true },
        where: eq(matchSessions.id, eventId),
      });
      if (!source) return { error: "EVENT_NOT_FOUND" } as const;
      await lockTeamForWrite(tx, source.teamId);
      const [event] = await tx
        .select()
        .from(matchSessions)
        .where(eq(matchSessions.id, eventId))
        .for("update");
      if (!event) return { error: "EVENT_NOT_FOUND" } as const;
      if (
        !(options?.shareToken && options.shareToken === event.shareToken) &&
        !(await canViewTeam(userId, event.teamId, tx)) &&
        !(await hasEventInvitation(tx, event.id, userId))
      )
        return { error: "EVENT_NOT_FOUND" } as const;
      if (isClosedEvent(event.status))
        return { error: "EVENT_CANCELLED" } as const;
      if (hasEventEnded(event)) return { error: "EVENT_ENDED" } as const;
      if (await isTeamArchived(event.teamId, tx))
        return { error: "TEAM_ARCHIVED" } as const;

      const priorityHours = event.rosterPriorityHours ?? 0;
      const priorityDeadline =
        event.startsAt.getTime() - priorityHours * 3_600_000;
      const priorityActive = priorityHours > 0 && Date.now() < priorityDeadline;
      if (
        (event.rosterOnly || priorityActive) &&
        !(await userBelongsToTeamRoster(event.teamId, userId, tx))
      )
        return {
          error: event.rosterOnly
            ? "EVENT_ROSTER_ONLY"
            : "EVENT_ROSTER_PRIORITY",
        } as const;
      if (await hasPendingFines(userId, event.teamId, tx))
        return { error: "EVENT_HAS_FINES" } as const;

      await claimEventInvitation(tx, eventId, userId);
      const existing = await tx.query.attendance.findFirst({
        where: and(
          eq(attendance.matchSessionId, eventId),
          eq(attendance.playerId, userId),
        ),
      });
      if (options?.requireInvitation && !existing)
        return { error: "EVENT_NOT_FOUND" } as const;

      await promoteEventWaitlist(tx, event);
      const status = await resolveAttendanceStatusForCapacity(
        tx,
        eventId,
        userId,
        event.capacity,
      );
      const now = new Date();
      const waitlistedAt =
        status === "reserve"
          ? existing?.status === "reserve"
            ? (existing.waitlistedAt ?? existing.createdAt ?? now)
            : now
          : null;
      const fields = { status, waitlistedAt, updatedAt: now };
      const [row] = await tx
        .insert(attendance)
        .values({ matchSessionId: eventId, playerId: userId, ...fields })
        .onConflictDoUpdate({
          target: [attendance.matchSessionId, attendance.playerId],
          set: fields,
        })
        .returning({ id: attendance.id });
      const { recorded } = await recordAttendanceResponse(tx, {
        eventId,
        attendanceId: row.id,
        playerId: userId,
        actorId: userId,
        source: "self",
        status,
      });
      // One transaction connection: the place is reserved after the answer is recorded.
      // react-doctor-disable-next-line react-doctor/server-sequential-independent-await
      const reservation = await reserveEventPlace(
        tx,
        eventId,
        userId,
        undefined,
        status === "confirmed",
      );
      const waitlistPosition =
        status === "reserve"
          ? await getWaitlistPosition(tx, eventId, userId)
          : null;
      return {
        status,
        reservation,
        changed: recorded,
        waitlistPosition,
        shareToken: event.shareToken,
      };
    });

    if (result.error) return { success: false as const, error: result.error };
    if (result.changed && result.status === "confirmed")
      await trackServerEvent(userId, "attendance_confirmed");
    revalidateAttendance(eventId, result.shareToken);
    scheduleCallupEmails([eventId]);
    return {
      success: true as const,
      ...result.reservation,
      status: result.status,
      waitlistPosition: result.waitlistPosition,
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
  if (!session?.user?.id)
    return { success: false as const, error: "UNAUTHORIZED" };
  if (!Number.isSafeInteger(eventId) || eventId <= 0)
    return { success: false as const, error: "EVENT_NOT_FOUND" };

  const userId = session.user.id;
  try {
    const result = await db.transaction(async tx => {
      const source = await tx.query.matchSessions.findFirst({
        columns: { teamId: true },
        where: eq(matchSessions.id, eventId),
      });
      if (!source) return { error: "EVENT_NOT_FOUND" } as const;
      await lockTeamForWrite(tx, source.teamId);
      const [event] = await tx
        .select()
        .from(matchSessions)
        .where(eq(matchSessions.id, eventId))
        .for("update");
      if (!event) return { error: "EVENT_NOT_FOUND" } as const;
      if (await isTeamArchived(event.teamId, tx))
        return { error: "TEAM_ARCHIVED" } as const;
      if (hasEventEnded(event) || event.status === "completed")
        return { error: "EVENT_ENDED" } as const;

      const held = await giveUpEventPlace(tx, eventId, userId);
      if (!held) return { cancelled: false } as const;

      await removeDuplicateInvitations(tx, eventId, userId, held.guestEmail);
      const team =
        isEnabled("fines") &&
        !isCancelledEventStatus(event.status) &&
        held.status === "confirmed" &&
        (event.priceCents ?? 0) > 0
          ? await tx.query.teams.findFirst({
              columns: { cancellationFineCents: true },
              where: eq(teams.id, event.teamId),
            })
          : undefined;
      const fine = lateCancellationFine(
        event.startsAt,
        held.status,
        team?.cancellationFineCents,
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
              eq(fines.teamPolicyApplied, true),
            ),
          )
          .limit(1);
        if (!existingFine)
          await tx.insert(fines).values({
            playerId: userId,
            matchSessionId: eventId,
            amountCents: fine,
            currency: event.currency,
            reason: "late_cancellation",
            status: "pending",
            teamPolicyApplied: true,
          });
      }

      await recordAttendanceResponse(tx, {
        eventId,
        attendanceId: held.id,
        playerId: userId,
        actorId: userId,
        source: "self",
        status: "cancelled",
      });
      await releaseUnpaidReservation(tx, eventId, userId);
      if (held.status === "confirmed") await promoteEventWaitlist(tx, event);
      return {
        cancelled: true,
        isLateCancellation: fine !== null,
        shareToken: event.shareToken,
        teamId: event.teamId,
        rosterOnly: event.rosterOnly,
      } as const;
    });

    if (result.error) return { success: false as const, error: result.error };
    if (result.cancelled) {
      await trackServerEvent(userId, "attendance_cancelled", {
        is_late_cancellation: result.isLateCancellation,
      });
      scheduleCallupEmails([eventId]);
      // Someone who left the team could read the event only through the place
      // they just gave up. Refreshing it here would show them "not found".
      if (
        result.rosterOnly &&
        !(await canReadRosterOnlyEvents(userId, result.teamId))
      )
        return { success: true as const, lostAccess: true };
      revalidateAttendance(eventId, result.shareToken);
    }
    return { success: true as const, lostAccess: false };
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

  if (!(await canReadSharedEvent(event, eventIdOrSlug))) {
    return { success: false as const, error: "EVENT_NOT_FOUND" };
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

export async function getMyEventWaitlistPosition(eventId: number) {
  if (!Number.isSafeInteger(eventId) || eventId <= 0) return null;
  const actor = await getAuthUser();
  const playerId = actor?.id ?? (await findGuestReservation(eventId))?.playerId;
  return playerId ? getWaitlistPosition(db, eventId, playerId) : null;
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
    console.error("Error fetching player history", classifyErrorSafely(error));
    return { success: false as const, error: "Failed to fetch history" };
  }
}

type ParticipantChange =
  | {
      action: "move";
      status: "confirmed" | "reserve" | "unavailable";
      expectedStatus?: string;
    }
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
      await lockTeamForWrite(tx, source.teamId);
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
        isClosedEvent(event.status) ||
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
        inArray(
          attendance.status,
          change.action === "move"
            ? [
                "confirmed",
                "reserve",
                "pending",
                "invited",
                "available",
                "unavailable",
                "refused",
                "maybe",
              ]
            : ["confirmed", "reserve"],
        ),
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
      if (
        "expectedStatus" in change &&
        change.expectedStatus &&
        change.expectedStatus !== participant.status
      )
        return { success: false as const, error: "PARTICIPANT_CHANGED" };

      let responseStatus = "cancelled";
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
          if (places.value >= resolveEffectiveCapacity(event.capacity)) {
            if (participant.status === "reserve")
              return { success: false as const, error: "EVENT_FULL" };
            responseStatus = "reserve";
          } else {
            responseStatus = "confirmed";
          }
        } else {
          responseStatus = change.status;
        }
        await tx
          .update(attendance)
          .set({
            status: responseStatus,
            waitlistedAt: responseStatus === "reserve" ? new Date() : null,
            updatedAt: new Date(),
          })
          .where(row);
      } else if (change.action === "block") {
        const team = isEnabled("fines")
          ? await tx.query.teams.findFirst({
              columns: { cancellationFineCents: true },
              where: eq(teams.id, event.teamId),
            })
          : null;
        const amount = team?.cancellationFineCents ?? 0;
        if (
          !participant.playerId ||
          participant.status !== "confirmed" ||
          !accessCan(access, "payments.manage") ||
          amount <= 0 ||
          !(event.priceCents && event.priceCents > 0) ||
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
              eq(fines.teamPolicyApplied, true),
            ),
          )
          .limit(1);
        if (prior)
          return { success: false as const, error: "PARTICIPANT_CHANGED" };
        await tx.insert(fines).values({
          playerId: participant.playerId,
          matchSessionId: eventId,
          amountCents: amount,
          currency: event.currency,
          reason: "manager_blocked",
          status: "pending",
          teamPolicyApplied: true,
        });
        responseStatus = "refused";
        await tx
          .update(attendance)
          .set({ status: responseStatus, updatedAt: new Date() })
          .where(row);
      } else {
        await tx.delete(attendance).where(row);
        if (participant.playerId)
          await removeDuplicateInvitations(
            tx,
            eventId,
            participant.playerId,
            participant.guestEmail,
          );
      }

      if (participant.playerId && responseStatus === "confirmed") {
        await reserveEventPlace(tx, eventId, participant.playerId);
      } else if (participant.playerId && participant.status === "confirmed") {
        await releaseUnpaidReservation(tx, eventId, participant.playerId);
      }
      await recordAttendanceResponse(tx, {
        eventId,
        attendanceId: change.action === "remove" ? null : participant.id,
        playerId: participant.playerId,
        actorId: authUser.id,
        source: "staff",
        status: responseStatus,
      });
      if (participant.status === "confirmed" && responseStatus !== "confirmed")
        await promoteEventWaitlist(tx, event, participant.id);

      return { success: true as const, shareToken: event.shareToken };
    });
    if (result.success && result.shareToken) {
      revalidateAttendance(eventId, result.shareToken);
      scheduleCallupEmails([eventId]);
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
  expectedStatus?: string,
) {
  if (
    newStatus !== "confirmed" &&
    newStatus !== "reserve" &&
    newStatus !== "unavailable"
  )
    return { success: false as const, error: "INVALID_STATUS" };
  return changeParticipant(eventId, targetUserId, {
    action: "move",
    status: newStatus,
    expectedStatus,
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
