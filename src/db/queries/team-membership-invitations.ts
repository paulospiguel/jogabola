import { createHash, randomBytes } from "node:crypto";
import { and, count, eq, gt, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  lockTeamForWrite,
  type TeamWriteTransaction,
} from "@/db/queries/team-authz";
import {
  teamMembershipInvitations as invitations,
  players,
  teamStaff,
  teams,
  user,
} from "@/db/schema";
import { hasRosterCapacity } from "@/lib/plan-usage";
import { insertRosterMember } from "@/lib/roster";
import { recordStaffEvent } from "@/lib/staff-audit";
import { type StaffTitle, TITLE_PRESETS } from "@/lib/staff-permissions";
import { can, getTeamAccess, isTeamArchived } from "@/lib/team-authz";
import type { ActionResult } from "@/types/common";

type InviteScope =
  | { kind: "roster"; position: string | null }
  | { kind: "staff"; title: StaffTitle; joinRoster: boolean };
type InviteInput = InviteScope & {
  teamId: number;
  email: string;
  name: string;
};
type Invitation = typeof invitations.$inferSelect;

const dayMs = 24 * 60 * 60_000;
const dailyTeamLimit = 100;
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const normalizeEmail = (email: string) => email.trim().toLowerCase();
const fail = (code: string) => ({ success: false as const, error: { code } });

async function mayInvite(
  tx: TeamWriteTransaction,
  teamId: number,
  senderId: string,
  kind: InviteScope["kind"],
) {
  if (kind === "roster") return can(senderId, teamId, "roster.manage", tx);
  return (await getTeamAccess(senderId, teamId, tx)).isOwner;
}

function openInvitation(
  teamId: number,
  email: string,
  kind: InviteScope["kind"],
) {
  return and(
    eq(invitations.teamId, teamId),
    eq(invitations.email, email),
    eq(invitations.kind, kind),
    isNull(invitations.acceptedAt),
    isNull(invitations.revokedAt),
  );
}

async function findLegacyPlayer(
  tx: TeamWriteTransaction,
  teamId: number,
  email: string,
) {
  return tx.query.players.findFirst({
    where: and(
      eq(players.teamId, teamId),
      sql`lower(${players.email}) = ${email}`,
      isNull(players.userId),
    ),
    columns: { id: true, position: true },
  });
}

export async function createMembershipInvitation(
  actorId: string,
  input: InviteInput,
) {
  const { teamId, kind } = input;
  const email = normalizeEmail(input.email);
  const now = new Date();
  const token = randomBytes(32).toString("base64url");
  const joinRoster = kind === "roster" || input.joinRoster;

  return db.transaction(async tx => {
    await lockTeamForWrite(tx, teamId);
    if (!(await mayInvite(tx, teamId, actorId, kind))) return fail("FORBIDDEN");
    if (await isTeamArchived(teamId, tx)) return fail("TEAM_ARCHIVED");
    const [team] = await tx
      .select({ name: teams.name })
      .from(teams)
      .where(eq(teams.id, teamId));
    if (!team) return fail("TEAM_NOT_FOUND");

    const account = await tx.query.user.findFirst({
      where: sql`lower(${user.email}) = ${email}`,
      columns: { id: true },
    });
    const access = account ? await getTeamAccess(account.id, teamId, tx) : null;
    if (kind === "roster" && access?.isAthlete)
      return fail("PLAYER_ALREADY_IN_TEAM");
    if (kind === "staff" && (access?.isOwner || access?.staff))
      return fail("STAFF_ALREADY_IN_TEAM");

    const emailScope = openInvitation(teamId, email, kind);
    const existing = await tx.query.teamMembershipInvitations.findFirst({
      where: and(emailScope, gt(invitations.expiresAt, now)),
      columns: { id: true },
    });
    if (existing) return fail("PLAYER_ALREADY_INVITED_TO_TEAM");

    if (
      joinRoster &&
      !access?.isAthlete &&
      !(await findLegacyPlayer(tx, teamId, email)) &&
      !(await hasRosterCapacity(teamId, tx, email))
    ) {
      return fail("PLAYER_LIMIT_REACHED");
    }

    const [sent] = await tx
      .select({ value: count() })
      .from(invitations)
      .where(
        and(
          eq(invitations.teamId, teamId),
          gt(invitations.createdAt, new Date(now.getTime() - dayMs)),
        ),
      );
    if (sent.value >= dailyTeamLimit) return fail("INVITATION_DAILY_LIMIT");

    await tx
      .update(invitations)
      .set({ revokedAt: now, email: "", name: "" })
      .where(and(emailScope, lte(invitations.expiresAt, now)));
    const [created] = await tx
      .insert(invitations)
      .values({
        teamId,
        invitedBy: actorId,
        email,
        name: input.name,
        kind,
        position: kind === "roster" ? input.position : null,
        staffTitle: kind === "staff" ? input.title : null,
        joinRoster,
        tokenDigest: digest(token),
        createdAt: now,
        expiresAt: new Date(now.getTime() + 7 * dayMs),
      })
      .returning({ id: invitations.id });

    return {
      success: true as const,
      data: { id: created.id, token, teamName: team.name, email, joinRoster },
    };
  });
}

async function findForAccount(
  executor: Pick<typeof db, "query">,
  tokenDigest: string,
  accountId: string,
): Promise<Invitation | null> {
  const [invite, account] = await Promise.all([
    executor.query.teamMembershipInvitations.findFirst({
      where: eq(invitations.tokenDigest, tokenDigest),
    }),
    executor.query.user.findFirst({
      where: eq(user.id, accountId),
      columns: { email: true, emailVerified: true },
    }),
  ]);
  if (!invite || !account?.emailVerified) return null;
  if (invite.acceptedAt) return invite.acceptedBy === accountId ? invite : null;
  if (invite.revokedAt || invite.expiresAt.getTime() <= Date.now()) return null;
  return invite.email === normalizeEmail(account.email) ? invite : null;
}

export async function readMembershipInvitation(
  token: string,
  accountId: string,
) {
  const invite = await findForAccount(db, digest(token), accountId);
  if (!invite) return null;
  const team = await db.query.teams.findFirst({
    where: and(eq(teams.id, invite.teamId), isNull(teams.archivedAt)),
    columns: { name: true },
  });
  if (!team) return null;
  return {
    teamId: invite.teamId,
    teamName: team.name,
    staffTitle: invite.staffTitle,
    joinRoster: invite.joinRoster,
    accepted: invite.acceptedAt !== null,
  };
}

export async function redactExpiredMembershipInvitations(now = new Date()) {
  await db
    .update(invitations)
    .set({ revokedAt: now, email: "", name: "" })
    .where(
      and(
        isNull(invitations.acceptedAt),
        isNull(invitations.revokedAt),
        lte(invitations.expiresAt, now),
      ),
    );
}

export async function acceptMembershipInvitation(
  token: string,
  accountId: string,
): Promise<ActionResult<{ teamId: number }>> {
  const tokenDigest = digest(token);
  const candidate = await findForAccount(db, tokenDigest, accountId);
  if (!candidate) return fail("INVITATION_UNAVAILABLE");

  return db.transaction(async tx => {
    await lockTeamForWrite(tx, candidate.teamId);
    await tx
      .select({ id: invitations.id })
      .from(invitations)
      .where(eq(invitations.id, candidate.id))
      .for("no key update");
    const invite = await findForAccount(tx, tokenDigest, accountId);
    if (!invite) return fail("INVITATION_UNAVAILABLE");
    if (invite.acceptedAt)
      return { success: true, data: { teamId: invite.teamId } };
    if (
      !invite.invitedBy ||
      !(await mayInvite(tx, invite.teamId, invite.invitedBy, invite.kind)) ||
      (await isTeamArchived(invite.teamId, tx))
    ) {
      return fail("INVITATION_UNAVAILABLE");
    }

    const access = await getTeamAccess(accountId, invite.teamId, tx);
    const legacy = invite.joinRoster
      ? await findLegacyPlayer(tx, invite.teamId, invite.email)
      : null;
    if (
      invite.joinRoster &&
      !access.isAthlete &&
      !legacy &&
      !(await hasRosterCapacity(invite.teamId, tx, invite.email))
    ) {
      return fail("PLAYER_LIMIT_REACHED");
    }

    if (
      invite.kind === "staff" &&
      invite.staffTitle &&
      !access.staff &&
      !access.isOwner
    ) {
      await tx
        .insert(teamStaff)
        .values({
          teamId: invite.teamId,
          userId: accountId,
          title: invite.staffTitle,
          permissions: TITLE_PRESETS[invite.staffTitle],
          createdBy: invite.invitedBy,
        })
        .onConflictDoNothing({ target: [teamStaff.teamId, teamStaff.userId] });
    }
    if (invite.joinRoster) {
      await insertRosterMember(
        tx,
        invite.teamId,
        accountId,
        invite.position ?? legacy?.position,
      );
      if (legacy) {
        await tx
          .update(players)
          .set({ userId: accountId })
          .where(eq(players.id, legacy.id));
      }
    }
    await tx
      .update(invitations)
      .set({
        acceptedAt: new Date(),
        acceptedBy: accountId,
        email: "",
        name: "",
      })
      .where(eq(invitations.id, invite.id));
    await recordStaffEvent(tx, {
      teamId: invite.teamId,
      actorUserId: accountId,
      subjectUserId: accountId,
      type: "membership_invitation_accepted",
      payload: {
        kind: invite.kind,
        invitedBy: invite.invitedBy,
        title: invite.staffTitle,
      },
    });
    return { success: true, data: { teamId: invite.teamId } };
  });
}
