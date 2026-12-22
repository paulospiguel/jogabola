"use server";

import { randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { claimEventInvitation } from "@/db/queries/event-invitations";
import { reserveEventPlace } from "@/db/queries/event-reservations";
import { attendance, guestEventOtp, matchSessions, user } from "@/db/schema";
import { trackServerEvent } from "@/lib/analytics-server";
import {
  getEmailDeliveryErrorCode,
  sendAttendanceConfirmed,
  sendGuestRsvpOtp,
} from "@/lib/email";
import { resolveAttendanceStatusForCapacity } from "@/lib/event-capacity";
import {
  emailBelongsToTeamRoster,
  normalizeRosterEmail,
} from "@/lib/event-roster-access";
import { hasEventEnded } from "@/lib/event-time";
import { hasPendingFines } from "@/lib/fines";
import { classifyErrorSafely } from "@/lib/safe-error";

function generateOTP() {
  return randomInt(100000, 1000000).toString();
}

function formatEventDate(d: Date) {
  return d.toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function formatEventTime(d: Date) {
  return d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
}

function isCancelledEventStatus(status: string | null | undefined) {
  return status === "cancelled" || status === "canceled";
}

async function getEventDetails(eventId: number) {
  const event = await db.query.matchSessions.findFirst({
    where: eq(matchSessions.id, eventId),
  });
  if (!event) return undefined;
  return {
    title: event.title,
    date: formatEventDate(event.startsAt),
    time: formatEventTime(event.startsAt),
    location: event.location,
    capacity:
      event.capacity != null && event.capacity > 0 ? event.capacity : 14,
    status: event.status,
    rosterOnly: event.rosterOnly,
    rosterPriorityHours: event.rosterPriorityHours ?? 0,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    teamId: event.teamId,
  };
}

async function ensureUser(email: string, name: string) {
  const existing = await db.query.user.findFirst({
    where: eq(user.email, email),
  });

  if (existing) return existing;

  const [ghostUser] = await db
    .insert(user)
    .values({
      id: crypto.randomUUID(),
      email,
      name,
      emailVerified: false,
    })
    .returning();

  return ghostUser;
}

export async function requestGuestOTP(
  eventId: number,
  name: string,
  email: string,
) {
  try {
    const event = await getEventDetails(eventId);
    if (!event || isCancelledEventStatus(event.status)) {
      return {
        success: false as const,
        errorCode: "EVENT_CANCELLED",
        error: "Este evento está cancelado e já não aceita confirmações.",
      };
    }

    if (hasEventEnded(event)) {
      return { success: false as const, error: "EVENT_ENDED" };
    }

    const normalizedEmail = normalizeRosterEmail(email);
    const isRoster = await emailBelongsToTeamRoster(
      event.teamId,
      normalizedEmail,
    );

    if (event.rosterOnly && !isRoster) {
      return {
        success: false as const,
        errorCode: "EVENT_ROSTER_ONLY",
        error: "Este evento é reservado ao plantel.",
      };
    }

    if (event.rosterPriorityHours > 0 && !isRoster) {
      const startsAt = new Date(event.startsAt);
      const priorityDeadline = new Date(
        startsAt.getTime() - event.rosterPriorityHours * 60 * 60 * 1000,
      );

      if (new Date() < priorityDeadline) {
        return {
          success: false as const,
          errorCode: "ROSTER_PRIORITY_ACTIVE",
          error: `Apenas membros do plantel podem confirmar presença até ${event.rosterPriorityHours}h antes do jogo.`,
        };
      }
    }

    const existingUser = await db.query.user.findFirst({
      where: eq(user.email, normalizedEmail),
    });

    if (existingUser) {
      const isBlocked = await hasPendingFines(existingUser.id);
      if (isBlocked) {
        return {
          success: false as const,
          error: "EVENT_HAS_FINES",
        };
      }
    }

    const existingOtp = await db.query.guestEventOtp.findFirst({
      where: and(
        eq(guestEventOtp.email, normalizedEmail),
        eq(guestEventOtp.matchSessionId, eventId),
      ),
    });
    const now = new Date();
    if (existingOtp?.lockedUntil && existingOtp.lockedUntil > now) {
      return { success: false as const, error: "OTP_LOCKED" };
    }
    if (
      existingOtp?.createdAt &&
      existingOtp.createdAt > new Date(now.getTime() - 60_000)
    ) {
      return { success: false as const, error: "OTP_COOLDOWN" };
    }

    const existingAttempts = existingOtp?.attempts ?? 0;
    const isExistingUnexpired = Boolean(
      existingOtp?.expiresAt && existingOtp.expiresAt > now,
    );

    if (isExistingUnexpired && existingAttempts >= 5) {
      return { success: false as const, error: "OTP_LOCKED" };
    }

    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
    let otp: string;

    if (existingOtp && isExistingUnexpired) {
      otp = existingOtp.otp;
      await db
        .update(guestEventOtp)
        .set({
          createdAt: now,
          expiresAt,
        })
        .where(
          and(
            eq(guestEventOtp.email, normalizedEmail),
            eq(guestEventOtp.matchSessionId, eventId),
          ),
        );
    } else if (existingOtp) {
      otp = generateOTP();
      const lockoutExpired = Boolean(
        existingOtp.lockedUntil && existingOtp.lockedUntil <= now,
      );
      const withinAttemptWindow = Boolean(
        !lockoutExpired &&
          existingOtp.createdAt &&
          existingOtp.createdAt > new Date(now.getTime() - 15 * 60_000),
      );
      const preservedAttempts = withinAttemptWindow ? existingAttempts : 0;

      await db
        .update(guestEventOtp)
        .set({
          otp,
          attempts: preservedAttempts,
          lockedUntil: null,
          createdAt: now,
          expiresAt,
        })
        .where(
          and(
            eq(guestEventOtp.email, normalizedEmail),
            eq(guestEventOtp.matchSessionId, eventId),
          ),
        );
    } else {
      otp = generateOTP();
      await db.insert(guestEventOtp).values({
        email: normalizedEmail,
        matchSessionId: eventId,
        otp,
        attempts: 0,
        expiresAt,
        createdAt: now,
      });
    }

    if (
      !process.env.RESEND_API_KEY &&
      !process.env.SMTP_HOST &&
      process.env.NODE_ENV !== "production"
    ) {
      console.log(`[guest-rsvp:otp] ${normalizedEmail} -> ${otp}`);
      return { success: true };
    }

    const emailResult = await sendGuestRsvpOtp(
      normalizedEmail,
      name,
      otp,
      event
        ? {
            title: event.title,
            date: `${event.date} · ${event.time}`,
            location: event.location,
          }
        : undefined,
    );

    if (!emailResult.success) {
      return {
        success: false as const,
        errorCode: getEmailDeliveryErrorCode(emailResult.error),
        error:
          "Não foi possível enviar o PIN por email. Confirma o email ou tenta novamente.",
      };
    }

    return { success: true };
  } catch (error) {
    console.error(
      "[guest-rsvp] requestGuestOTP failed:",
      classifyErrorSafely(error),
    );
    return {
      success: false as const,
      error: "Erro ao enviar PIN. Tenta de novo.",
    };
  }
}

export async function verifyGuestOTP(
  eventId: number,
  email: string,
  otp: string,
  name: string,
) {
  try {
    const event = await getEventDetails(eventId);
    if (!event || isCancelledEventStatus(event.status)) {
      return {
        success: false as const,
        errorCode: "EVENT_CANCELLED",
        error: "Este evento está cancelado e já não aceita confirmações.",
      };
    }

    if (hasEventEnded(event)) {
      return { success: false as const, error: "EVENT_ENDED" };
    }

    const normalizedEmail = normalizeRosterEmail(email);
    const isRoster = await emailBelongsToTeamRoster(
      event.teamId,
      normalizedEmail,
    );

    if (event.rosterOnly && !isRoster) {
      return {
        success: false as const,
        errorCode: "EVENT_ROSTER_ONLY",
        error: "Este evento é reservado ao plantel.",
      };
    }

    if (event.rosterPriorityHours > 0 && !isRoster) {
      const startsAt = new Date(event.startsAt);
      const priorityDeadline = new Date(
        startsAt.getTime() - event.rosterPriorityHours * 60 * 60 * 1000,
      );

      if (new Date() < priorityDeadline) {
        return {
          success: false as const,
          error: "EVENT_ROSTER_PRIORITY",
        };
      }
    }

    const record = await db.query.guestEventOtp.findFirst({
      where: and(
        eq(guestEventOtp.email, normalizedEmail),
        eq(guestEventOtp.matchSessionId, eventId),
      ),
    });

    if (!record) {
      return { success: false as const, error: "Código inválido ou expirado" };
    }

    const now = new Date();
    if (
      (record.lockedUntil && record.lockedUntil > now) ||
      record.attempts >= 5
    ) {
      return { success: false as const, error: "OTP_LOCKED" };
    }
    if (record.expiresAt <= now) {
      if (record.attempts === 0) {
        await db.delete(guestEventOtp).where(eq(guestEventOtp.id, record.id));
      }
      return { success: false as const, error: "Código inválido ou expirado" };
    }

    const provided = Buffer.from(otp);
    const expected = Buffer.from(record.otp);
    const matches =
      provided.length === expected.length &&
      timingSafeEqual(provided, expected);
    if (!matches) {
      const lockUntilIso = new Date(now.getTime() + 15 * 60_000).toISOString();
      await db
        .update(guestEventOtp)
        .set({
          attempts: sql`${guestEventOtp.attempts} + 1`,
          lockedUntil: sql`CASE WHEN ${guestEventOtp.attempts} + 1 >= 5 THEN CAST(${lockUntilIso} AS timestamp) ELSE ${guestEventOtp.lockedUntil} END`,
        })
        .where(eq(guestEventOtp.id, record.id));
      return { success: false as const, error: "Código inválido ou expirado" };
    }

    // Ensure we have a user (Ghost or real)
    const targetUser = await ensureUser(normalizedEmail, name);

    const guestAccessToken = randomUUID();
    const { assignedStatus, reservation } = await db.transaction(async tx => {
      const assignedStatus = await resolveAttendanceStatusForCapacity(
        tx,
        eventId,
        targetUser.id,
        event.capacity,
      );

      await claimEventInvitation(tx, eventId, targetUser.id, normalizedEmail);
      await tx
        .insert(attendance)
        .values({
          matchSessionId: eventId,
          playerId: targetUser.id,
          guestName: name,
          guestEmail: normalizedEmail,
          status: assignedStatus,
        })
        .onConflictDoUpdate({
          target: [attendance.matchSessionId, attendance.playerId],
          set: {
            guestName: name,
            guestEmail: normalizedEmail,
            status: assignedStatus,
            updatedAt: new Date(),
          },
        })
        .returning({ id: attendance.id });

      const reservation = await reserveEventPlace(
        tx,
        eventId,
        targetUser.id,
        guestAccessToken,
      );
      await tx.delete(guestEventOtp).where(eq(guestEventOtp.id, record.id));

      return { assignedStatus, reservation };
    });

    await trackServerEvent(targetUser.id, "guest_rsvp_completed", {
      event_id: eventId,
    });

    revalidatePath(`/event/${eventId}`);
    revalidatePath(`/arena/events/${eventId}`);

    // Joining the waiting list is not a confirmed place.
    if (assignedStatus === "confirmed") {
      const confirmedCount = await db.query.attendance.findMany({
        where: and(
          eq(attendance.matchSessionId, eventId),
          eq(attendance.status, "confirmed"),
        ),
      });

      sendAttendanceConfirmed(
        normalizedEmail,
        name,
        {
          id: eventId,
          title: event.title,
          date: event.date,
          time: event.time,
          location: event.location,
          spotsLeft: Math.max(0, event.capacity - confirmedCount.length),
        },
        true,
      ).catch(err =>
        console.error(
          "[guest-rsvp] confirmation email failed:",
          classifyErrorSafely(err),
        ),
      );
    }

    return {
      success: true as const,
      ...reservation,
      status: assignedStatus,
      guestData: {
        id: targetUser.id,
        email: normalizedEmail,
        name: name,
      },
    };
  } catch (error) {
    console.error(
      "[guest-rsvp] verifyGuestOTP failed:",
      classifyErrorSafely(error),
    );
    return {
      success: false as const,
      error: "Erro ao verificar PIN. Tenta de novo.",
    };
  }
}
