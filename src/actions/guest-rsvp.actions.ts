"use server";

import { randomInt, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { db } from "@/db/client";
import {
  giveUpEventPlace,
  recordAttendanceResponse,
} from "@/db/queries/attendance-responses";
import {
  claimEventInvitation,
  removeDuplicateInvitations,
} from "@/db/queries/event-invitations";
import {
  releaseUnpaidReservation,
  reserveEventPlace,
} from "@/db/queries/event-reservations";
import { promoteEventWaitlist } from "@/db/queries/event-waitlist";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import {
  attendance,
  fines,
  guestEventOtp,
  matchReservations,
  matchSessions,
  teams,
  user,
} from "@/db/schema";
import { trackServerEvent } from "@/lib/analytics-server";
import { scheduleCallupEmails } from "@/lib/callup-email-delivery";
import { sendAttendanceConfirmed, sendGuestRsvpOtp } from "@/lib/email";
import { emailDate, emailMessages } from "@/lib/email-messages";
import { resolveAttendanceStatusForCapacity } from "@/lib/event-capacity";
import {
  emailBelongsToTeamRoster,
  normalizeRosterEmail,
} from "@/lib/event-roster-access";
import { hasEventEnded, lateCancellationFine } from "@/lib/event-time";
import { isEnabled } from "@/lib/features";
import { hasPendingFines } from "@/lib/fines";
import { takeGuestOtpBudget } from "@/lib/guest-otp-budget";
import {
  findGuestReservation,
  newGuestAccess,
  setGuestAccessCookie,
} from "@/lib/reservation-access";
import { classifyErrorSafely } from "@/lib/safe-error";
import { canReadSharedEvent } from "@/lib/shared-event-access";
import { getUserLocale } from "@/lib/utils";

const inputSchema = z.object({
  eventId: z.number().int().positive(),
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254).transform(normalizeRosterEmail),
  shareToken: z.string().uuid().optional(),
  manage: z.boolean().default(false),
});
const invalidOtp = { success: false as const, error: "INVALID_OTP" };
const lockedOtp = { success: false as const, error: "OTP_LOCKED" };
const neutralRequest = { success: true as const };

type GuestEvent = typeof matchSessions.$inferSelect;

function isClosed(event: GuestEvent) {
  return (
    ["cancelled", "canceled", "completed"].includes(event.status) ||
    hasEventEnded(event)
  );
}

async function getAccessibleEvent(eventId: number, shareToken?: string) {
  const event = await db.query.matchSessions.findFirst({
    where: eq(matchSessions.id, eventId),
  });
  return event && (await canReadSharedEvent(event, shareToken)) ? event : null;
}

function otpForEvent(eventId: number, email: string) {
  return and(
    eq(guestEventOtp.email, email),
    eq(guestEventOtp.matchSessionId, eventId),
  );
}

export async function requestGuestOTP(
  eventId: number,
  name: string,
  email: string,
  shareToken?: string,
  manage = false,
) {
  const input = inputSchema.safeParse({
    eventId,
    name,
    email,
    shareToken,
    manage,
  });
  if (!input.success)
    return { success: false as const, error: "INVALID_INPUT" };

  try {
    // The limit depends on the origin only, so this answer says nothing about
    // the email, and nobody waits for a code that was not sent.
    if (!(await takeGuestOtpBudget("request"))) return lockedOtp;
    const event = await getAccessibleEvent(eventId, shareToken);
    if (!event || (!manage && isClosed(event))) return neutralRequest;
    const normalizedEmail = input.data.email;
    const otp = await db.transaction(async tx => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`guest-otp:${eventId}:${normalizedEmail}`}, 0))`,
      );
      const existing = await tx.query.guestEventOtp.findFirst({
        where: otpForEvent(eventId, normalizedEmail),
      });
      const now = new Date();
      if (existing?.lockedUntil && existing.lockedUntil > now) return null;
      if (
        existing?.createdAt &&
        now.getTime() - existing.createdAt.getTime() < 60_000
      )
        return null;
      const unexpired = existing && existing.expiresAt > now;
      if (unexpired && existing.attempts >= 5) return null;
      const withinLimit =
        existing?.createdAt &&
        !existing.lockedUntil &&
        now.getTime() - existing.createdAt.getTime() < 15 * 60_000;
      const code = unexpired
        ? existing.otp
        : randomInt(100000, 1000000).toString();
      const values = {
        otp: code,
        attempts: unexpired || withinLimit ? existing.attempts : 0,
        lockedUntil: null,
        expiresAt: new Date(now.getTime() + 10 * 60_000),
        createdAt: now,
      };
      if (existing) {
        await tx
          .update(guestEventOtp)
          .set(values)
          .where(eq(guestEventOtp.id, existing.id));
      } else {
        await tx.insert(guestEventOtp).values({
          ...values,
          email: normalizedEmail,
          matchSessionId: eventId,
        });
      }
      return code;
    });
    if (
      otp &&
      (process.env.RESEND_API_KEY ||
        process.env.SMTP_HOST ||
        process.env.NODE_ENV === "production")
    ) {
      const result = await sendGuestRsvpOtp(
        normalizedEmail,
        input.data.name,
        otp,
      );
      if (!result.success) console.error("guest_rsvp_otp_delivery_failed");
    }
  } catch (error) {
    console.error("guest_rsvp_otp_request_failed", classifyErrorSafely(error));
  }
  return neutralRequest;
}

export async function verifyGuestOTP(
  eventId: number,
  email: string,
  otp: string,
  name: string,
  shareToken?: string,
  manage = false,
) {
  const input = inputSchema
    .extend({ otp: z.string().regex(/^\d{6}$/) })
    .safeParse({ eventId, name, email, shareToken, manage, otp });
  if (!input.success) return invalidOtp;

  try {
    if (!(await takeGuestOtpBudget("verify"))) return lockedOtp;
    const event = await getAccessibleEvent(eventId, shareToken);
    if (!event) return invalidOtp;
    const normalizedEmail = input.data.email;
    const requestLocale = await getUserLocale();
    const result = await db.transaction(async tx => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`guest-otp:${eventId}:${normalizedEmail}`}, 0))`,
      );
      const record = await tx.query.guestEventOtp.findFirst({
        where: otpForEvent(eventId, normalizedEmail),
      });
      const now = new Date();
      if (!record) return invalidOtp;
      if (record.lockedUntil && record.lockedUntil > now) return lockedOtp;
      if (record.expiresAt <= now) {
        if (record.attempts === 0)
          await tx.delete(guestEventOtp).where(eq(guestEventOtp.id, record.id));
        return invalidOtp;
      }
      if (record.attempts >= 5) return lockedOtp;
      const expected = Buffer.from(record.otp);
      const provided = Buffer.from(otp);
      if (
        provided.length !== expected.length ||
        !timingSafeEqual(provided, expected)
      ) {
        await tx
          .update(guestEventOtp)
          .set({
            attempts: record.attempts + 1,
            lockedUntil:
              record.attempts + 1 >= 5
                ? new Date(now.getTime() + 15 * 60_000)
                : null,
          })
          .where(eq(guestEventOtp.id, record.id));
        return invalidOtp;
      }
      await tx.delete(guestEventOtp).where(eq(guestEventOtp.id, record.id));

      await lockTeamForWrite(tx, event.teamId);
      const team = await tx.query.teams.findFirst({
        columns: { archivedAt: true },
        where: eq(teams.id, event.teamId),
      });
      if (!team || team.archivedAt)
        return { success: false as const, error: "EVENT_ENDED" };
      const [current] = await tx
        .select()
        .from(matchSessions)
        .where(eq(matchSessions.id, eventId))
        .for("update");
      if (!current) return invalidOtp;
      let actor = await tx.query.user.findFirst({
        where: sql`lower(${user.email}) = ${normalizedEmail}`,
      });
      const access = newGuestAccess();

      if (manage) {
        if (!actor)
          return {
            success: false as const,
            error: "GUEST_RESERVATION_NOT_FOUND",
          };
        const [reservation] = await tx
          .update(matchReservations)
          .set(access)
          .where(
            and(
              eq(matchReservations.matchSessionId, eventId),
              eq(matchReservations.playerId, actor.id),
            ),
          )
          .returning({ id: matchReservations.id });
        if (!reservation)
          return {
            success: false as const,
            error: "GUEST_RESERVATION_NOT_FOUND",
          };
        return {
          success: true as const,
          status: null,
          access,
          reservationId: reservation.id,
        };
      }

      if (isClosed(current))
        return { success: false as const, error: "EVENT_ENDED" };
      const isRoster = await emailBelongsToTeamRoster(
        event.teamId,
        normalizedEmail,
        tx,
      );
      const priorityHours = current.rosterPriorityHours ?? 0;
      if (!isRoster && current.rosterOnly)
        return { success: false as const, error: "EVENT_ROSTER_ONLY" };
      if (
        !isRoster &&
        priorityHours > 0 &&
        now.getTime() < current.startsAt.getTime() - priorityHours * 3_600_000
      ) {
        return { success: false as const, error: "EVENT_ROSTER_PRIORITY" };
      }
      if (actor && (await hasPendingFines(actor.id, event.teamId, tx))) {
        return { success: false as const, error: "EVENT_HAS_FINES" };
      }
      if (!actor) {
        [actor] = await tx
          .insert(user)
          .values({
            id: crypto.randomUUID(),
            email: normalizedEmail,
            name: input.data.name,
            emailVerified: false,
            locale: requestLocale,
          })
          .onConflictDoNothing({ target: user.email })
          .returning();
        actor ??= await tx.query.user.findFirst({
          where: eq(user.email, normalizedEmail),
        });
      }
      if (!actor) return invalidOtp;

      await claimEventInvitation(tx, eventId, actor.id, normalizedEmail);
      await promoteEventWaitlist(tx, current);
      const status = await resolveAttendanceStatusForCapacity(
        tx,
        eventId,
        actor.id,
        current.capacity,
      );
      // One transaction connection: capacity is resolved after the waitlist is promoted.
      // react-doctor-disable-next-line react-doctor/server-sequential-independent-await
      const previous = await tx.query.attendance.findFirst({
        where: and(
          eq(attendance.matchSessionId, eventId),
          eq(attendance.playerId, actor.id),
        ),
      });
      const waitlistedAt =
        status === "reserve"
          ? previous?.status === "reserve"
            ? (previous.waitlistedAt ?? previous.createdAt ?? now)
            : now
          : null;
      const [response] = await tx
        .insert(attendance)
        .values({
          matchSessionId: eventId,
          playerId: actor.id,
          guestName: input.data.name,
          guestEmail: normalizedEmail,
          status,
          waitlistedAt,
        })
        .onConflictDoUpdate({
          target: [attendance.matchSessionId, attendance.playerId],
          set: { status, waitlistedAt, updatedAt: now },
        })
        .returning({ id: attendance.id });
      // One transaction connection: the place is reserved after the answer is saved.
      // react-doctor-disable-next-line react-doctor/server-sequential-independent-await
      const reservation = await reserveEventPlace(
        tx,
        eventId,
        actor.id,
        undefined,
        status === "confirmed",
      );
      await tx
        .update(matchReservations)
        .set(access)
        .where(eq(matchReservations.id, reservation.reservationId));
      const { recorded } = await recordAttendanceResponse(tx, {
        eventId,
        attendanceId: response.id,
        playerId: actor.id,
        actorId: actor.id,
        source: "guest",
        status,
      });

      return {
        success: true as const,
        status,
        access,
        reservationId: reservation.reservationId,
        protectedPaymentStatus: reservation.protectedPaymentStatus,
        actorId: actor.id,
        changed: recorded,
      };
    });
    if (!result.success) return result;

    await setGuestAccessCookie(eventId, result.access.guestAccessToken);
    revalidatePath(`/event/${event.shareToken}`);
    revalidatePath(`/arena/events/${eventId}`);

    scheduleCallupEmails([eventId]);
    if (result.changed && result.actorId) {
      await trackServerEvent(result.actorId, "guest_rsvp_completed", {}).catch(
        () => undefined,
      );
      if (result.status === "confirmed") {
        const t = await getTranslations("athleteRsvp");
        const { locale } = emailMessages(requestLocale);
        await sendAttendanceConfirmed(
          normalizedEmail,
          input.data.name,
          {
            id: eventId,
            eventRef: event.shareToken,
            actionLabel: t("guestManage"),
            title: event.title,
            date: emailDate(event.startsAt, locale, {}),
            time: emailDate(event.startsAt, locale, {
              hour: "2-digit",
              minute: "2-digit",
            }),
            location: event.location,
          },
          true,
        ).catch(error =>
          console.error(
            "guest_rsvp_confirmation_failed",
            classifyErrorSafely(error),
          ),
        );
      }
    }
    return {
      success: true as const,
      status: result.status,
      reservationId: result.reservationId,
      protectedPaymentStatus: result.protectedPaymentStatus,
    };
  } catch (error) {
    console.error("guest_rsvp_verification_failed", classifyErrorSafely(error));
    return invalidOtp;
  }
}

export async function cancelGuestAttendance(eventId: number) {
  if (!Number.isSafeInteger(eventId) || eventId <= 0)
    return { success: false as const, error: "EVENT_NOT_FOUND" };
  const reservation = await findGuestReservation(eventId);
  if (!reservation) return { success: false as const, error: "UNAUTHORIZED" };
  const event = await db.query.matchSessions.findFirst({
    where: eq(matchSessions.id, eventId),
  });
  if (!event) return { success: false as const, error: "EVENT_NOT_FOUND" };
  const error = await db.transaction(async tx => {
    await lockTeamForWrite(tx, event.teamId);
    const team = await tx.query.teams.findFirst({
      where: eq(teams.id, event.teamId),
    });
    // One transaction connection: the event is locked after the team, always in that order.
    // react-doctor-disable-next-line react-doctor/server-sequential-independent-await
    const [current] = await tx
      .select()
      .from(matchSessions)
      .where(eq(matchSessions.id, eventId))
      .for("update");
    if (!current || !team || team.archivedAt || isClosed(current))
      return "EVENT_ENDED";
    const held = await giveUpEventPlace(tx, eventId, reservation.playerId);
    if (!held) return null;
    await removeDuplicateInvitations(
      tx,
      eventId,
      reservation.playerId,
      held.guestEmail,
    );
    const fine =
      isEnabled("fines") && (current.priceCents ?? 0) > 0
        ? lateCancellationFine(
            current.startsAt,
            held.status,
            team.cancellationFineCents,
          )
        : null;
    if (fine !== null) {
      const [existing] = await tx
        .select({ id: fines.id })
        .from(fines)
        .where(
          and(
            eq(fines.matchSessionId, eventId),
            eq(fines.playerId, reservation.playerId),
            eq(fines.teamPolicyApplied, true),
          ),
        )
        .limit(1);
      if (!existing)
        await tx.insert(fines).values({
          playerId: reservation.playerId,
          matchSessionId: eventId,
          amountCents: fine,
          currency: current.currency,
          reason: "late_cancellation",
          teamPolicyApplied: true,
        });
    }
    await releaseUnpaidReservation(tx, eventId, reservation.playerId);
    await recordAttendanceResponse(tx, {
      eventId,
      attendanceId: held.id,
      playerId: reservation.playerId,
      actorId: reservation.playerId,
      source: "guest",
      status: "cancelled",
    });
    if (held.status === "confirmed") await promoteEventWaitlist(tx, current);
    return null;
  });
  if (error) return { success: false as const, error };
  scheduleCallupEmails([eventId]);
  revalidatePath(`/event/${event.shareToken}`);
  revalidatePath(`/arena/events/${eventId}`);
  return { success: true as const };
}
