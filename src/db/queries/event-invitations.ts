import { and, eq, isNull, sql } from "drizzle-orm";
import { attendance, user } from "@/db/schema";
import type { CapacityExecutor } from "@/lib/event-capacity";

function verifiedAccountEmail(playerId: string) {
  return sql`(select lower(trim(email)) from ${user} where id=${playerId} and email_verified)`;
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
        eq(attendance.status, "pending"),
        sql`${attendance.id} = (
      select min(invite.id) from ${attendance} invite
      where invite.match_session_id = ${eventId} and invite.player_id is null
        and invite.status = 'pending' and lower(trim(invite.guest_email)) = ${email}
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
      eq(attendance.status, "pending"),
      sql`nullif(lower(trim(${attendance.guestEmail})), '') in
      (${verifiedAccountEmail(playerId)}, ${guestEmail?.trim().toLowerCase() || null})`,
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
