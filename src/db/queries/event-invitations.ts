import { and, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { attendance, matchSessions, user } from "@/db/schema";
import type { CapacityExecutor } from "@/lib/event-capacity";

function verifiedAccountEmail(playerId: string) {
  return sql`(select lower(trim(email)) from ${user} where id=${playerId} and email_verified)`;
}

export async function hasEventInvitation(
  tx: CapacityExecutor,
  eventId: number,
  playerId: string,
) {
  const [record] = await tx
    .select({ id: attendance.id })
    .from(attendance)
    .where(
      and(
        eq(attendance.matchSessionId, eventId),
        or(
          eq(attendance.playerId, playerId),
          and(
            isNull(attendance.playerId),
            sql`lower(trim(${attendance.guestEmail})) = ${verifiedAccountEmail(playerId)}`,
          ),
        ),
      ),
    )
    .limit(1);
  return Boolean(record);
}

// Only an OTP for this event or the verified account email may claim an invitation.
// The caller already holds the event lock. Keep the invitation's ID and creation time.
export async function claimEventInvitation(
  tx: CapacityExecutor,
  eventId: number,
  playerId: string,
  verifiedGuestEmail?: string,
) {
  const email = verifiedGuestEmail ?? verifiedAccountEmail(playerId);
  await tx
    .update(attendance)
    .set({ playerId })
    .where(
      and(
        eq(attendance.matchSessionId, eventId),
        isNull(attendance.playerId),
        inArray(attendance.status, [
          "pending",
          "invited",
          "confirmed",
          "reserve",
          "unavailable",
          "available",
          "maybe",
        ]),
        sql`${attendance.id} = (
      select invite.id from ${attendance} invite
      where invite.match_session_id = ${eventId} and invite.player_id is null
        and invite.status in ('pending','invited','confirmed','reserve','unavailable','available','maybe')
        and lower(trim(invite.guest_email)) = ${email}
      order by case invite.status when 'confirmed' then 0 when 'reserve' then 1
        when 'pending' then 3 when 'invited' then 3 else 2 end, invite.id
      limit 1
    )`,
        sql`not exists (select 1 from ${attendance} existing
      where existing.match_session_id = ${eventId} and existing.player_id = ${playerId})`,
      ),
    );
}

// A duplicate pending invitation must not resurface when its reply is withdrawn.
// Only discard unlinked duplicates of this exact event and verified identity.
export async function removeDuplicateInvitations(
  tx: CapacityExecutor,
  eventId: number,
  playerId: string,
  guestEmail: string | null,
) {
  await tx.delete(attendance).where(
    and(
      eq(attendance.matchSessionId, eventId),
      isNull(attendance.playerId),
      inArray(attendance.status, ["pending", "invited"]),
      sql`nullif(lower(trim(${attendance.guestEmail})), '') in
      (${verifiedAccountEmail(playerId)}, ${guestEmail?.trim().toLowerCase() || null})`,
    ),
  );
}

/**
 * Someone who left the roster is no longer expected to reply to the team's next
 * events. Confirmed places, past events and payments stay as they are.
 */
export async function withdrawPendingCallups(
  tx: CapacityExecutor,
  teamId: number,
  member: { playerId: string } | { email: string },
) {
  await tx.delete(attendance).where(
    and(
      inArray(
        attendance.matchSessionId,
        tx
          .select({ id: matchSessions.id })
          .from(matchSessions)
          .where(
            and(
              eq(matchSessions.teamId, teamId),
              gt(matchSessions.startsAt, new Date()),
            ),
          ),
      ),
      inArray(attendance.status, ["pending", "invited"]),
      "playerId" in member
        ? eq(attendance.playerId, member.playerId)
        : and(
            isNull(attendance.playerId),
            sql`lower(trim(${attendance.guestEmail})) = ${member.email.trim().toLowerCase()}`,
          ),
    ),
  );
}

// Older RSVPs could leave a second, unlinked invitation. Hide only that shadow
// row, never a namesake, an unverified address, or a reply in another event.
export function currentEventAttendance(eventId: number) {
  return and(
    eq(attendance.matchSessionId, eventId),
    sql`(
    ${attendance.status} <> 'pending' or ${attendance.playerId} is not null or
    nullif(trim(${attendance.guestEmail}), '') is null or not exists (
      select 1 from ${attendance} reply
      left join ${user} account on account.id = reply.player_id
      where reply.match_session_id = ${eventId} and reply.id <> ${attendance.id}
        and (
          (reply.player_id is not null and (
            (account.email_verified and lower(trim(account.email)) = lower(trim(${attendance.guestEmail})))
            or lower(trim(reply.guest_email)) = lower(trim(${attendance.guestEmail}))
          ))
          or (reply.player_id is null and reply.id < ${attendance.id} and reply.status = 'pending'
            and lower(trim(reply.guest_email)) = lower(trim(${attendance.guestEmail})))
        )
    )
  )`,
  );
}
