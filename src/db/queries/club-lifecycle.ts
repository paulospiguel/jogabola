import { and, asc, count, eq, isNotNull } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type * as schema from "@/db/schema";
import {
  clubAuditEvents,
  clubMembers,
  clubOwnershipTransfers,
  clubs,
  fixtures,
  teams,
  user as userTable,
} from "@/db/schema";
import {
  type ClubClosureDecision,
  type ClubClosureFacts,
  evaluateClubClosure,
} from "@/lib/lifecycle-policy";
import type {
  ClubIdScopeInput,
  DeleteClubPermanentlyInput,
  UpdateClubProfileInput,
} from "@/schemas/lifecycle.schema";
import type { ActionResult } from "@/types/common";

export type ClubLifecycleDb = PostgresJsDatabase<typeof schema>;
type Transaction = Parameters<Parameters<ClubLifecycleDb["transaction"]>[0]>[0];
type Executor = ClubLifecycleDb | Transaction;

export interface ClubTransferCandidate {
  userId: string;
  name: string;
  image: string | null;
  role: "admin" | "member";
}

export interface ClubLifecycleStatusDto {
  club: {
    id: number;
    name: string;
    ownerId: string | null;
    archivedAt: string | null;
  };
  owner: {
    id: string;
    name: string;
    email: string | null;
    image: string | null;
  } | null;
  isOwner: boolean;
  facts: ClubClosureFacts | null;
  decision: ClubClosureDecision | null;
  candidates: ClubTransferCandidate[];
}

export interface ArchivedClubSummary {
  id: number;
  name: string;
  isOwner: boolean;
  role: "admin" | "member";
  archivedAt: string;
}

interface LockedClubRow {
  id: number;
  name: string;
  ownerId: string | null;
  archivedAt: Date | null;
}

async function collectClubFacts(
  executor: Executor,
  clubId: number,
  isArchived: boolean,
): Promise<ClubClosureFacts> {
  const [[teamsRow], [fixturesRow]] = await Promise.all([
    executor
      .select({ value: count() })
      .from(teams)
      .where(eq(teams.clubId, clubId)),
    executor
      .select({ value: count() })
      .from(fixtures)
      .where(eq(fixtures.clubId, clubId)),
  ]);

  return {
    teamsCount: teamsRow?.value ?? 0,
    fixturesCount: fixturesRow?.value ?? 0,
    isArchived,
  };
}

async function lockOwnedClub(
  tx: Transaction,
  clubId: number,
  userId: string,
): Promise<
  | { ok: true; row: LockedClubRow }
  | { ok: false; failure: Extract<ActionResult<never>, { success: false }> }
> {
  const [locked] = await tx
    .select({
      id: clubs.id,
      name: clubs.name,
      ownerId: clubs.ownerId,
      archivedAt: clubs.archivedAt,
    })
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .for("update");

  if (!locked) {
    return {
      ok: false,
      failure: { success: false, error: { code: "CLUB_NOT_FOUND" } },
    };
  }
  if (locked.ownerId !== userId) {
    const [member] = await tx
      .select({ id: clubMembers.id })
      .from(clubMembers)
      .where(
        and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, userId)),
      )
      .limit(1);
    return {
      ok: false,
      failure: {
        success: false,
        error: { code: member ? "FORBIDDEN" : "CLUB_NOT_FOUND" },
      },
    };
  }
  return { ok: true, row: locked };
}

function runOwnerClubMutation<T>(
  db: ClubLifecycleDb,
  clubId: number,
  userId: string,
  fn: (tx: Transaction, club: LockedClubRow) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  return db.transaction(async tx => {
    const locked = await lockOwnedClub(tx, clubId, userId);
    if (!locked.ok) return locked.failure;
    return fn(tx, locked.row);
  });
}

export async function getClubLifecycleStatus(
  db: ClubLifecycleDb,
  userId: string,
  input: ClubIdScopeInput,
): Promise<ActionResult<ClubLifecycleStatusDto>> {
  const [membership] = await db
    .select({ role: clubMembers.role })
    .from(clubMembers)
    .where(
      and(eq(clubMembers.clubId, input.clubId), eq(clubMembers.userId, userId)),
    )
    .limit(1);

  if (!membership) {
    return { success: false, error: { code: "CLUB_NOT_FOUND" } };
  }

  const [clubRow] = await db
    .select({
      id: clubs.id,
      name: clubs.name,
      ownerId: clubs.ownerId,
      archivedAt: clubs.archivedAt,
    })
    .from(clubs)
    .where(eq(clubs.id, input.clubId))
    .limit(1);

  if (!clubRow) {
    return { success: false, error: { code: "CLUB_NOT_FOUND" } };
  }

  const isArchived = clubRow.archivedAt !== null;
  const isOwner = clubRow.ownerId === userId;
  const isAdmin = membership.role === "admin";
  const canViewOwnerEmail = isOwner || isAdmin;

  const [facts, ownerRow, memberRows] = await Promise.all([
    isOwner ? collectClubFacts(db, input.clubId, isArchived) : null,
    clubRow.ownerId
      ? db
          .select({
            id: userTable.id,
            name: userTable.name,
            email: userTable.email,
            image: userTable.image,
          })
          .from(userTable)
          .where(eq(userTable.id, clubRow.ownerId))
          .limit(1)
          .then(rows =>
            rows[0]
              ? {
                  ...rows[0],
                  email: canViewOwnerEmail ? rows[0].email : null,
                }
              : null,
          )
      : Promise.resolve(null),
    isOwner
      ? db
          .select({
            userId: userTable.id,
            name: userTable.name,
            image: userTable.image,
            role: clubMembers.role,
          })
          .from(clubMembers)
          .innerJoin(userTable, eq(userTable.id, clubMembers.userId))
          .where(eq(clubMembers.clubId, input.clubId))
          .orderBy(asc(userTable.name))
      : Promise.resolve([]),
  ]);

  const candidates: ClubTransferCandidate[] = memberRows.filter(
    member => member.userId !== userId,
  );

  return {
    success: true,
    data: {
      club: {
        ...clubRow,
        archivedAt: clubRow.archivedAt
          ? clubRow.archivedAt.toISOString()
          : null,
      },
      owner: ownerRow,
      isOwner,
      facts,
      decision: facts ? evaluateClubClosure(facts) : null,
      candidates,
    },
  };
}

export function updateClubProfile(
  db: ClubLifecycleDb,
  userId: string,
  input: UpdateClubProfileInput,
): Promise<ActionResult<{ id: number; name: string }>> {
  return runOwnerClubMutation(db, input.clubId, userId, async (tx, locked) => {
    if (locked.archivedAt !== null) {
      return { success: false, error: { code: "CLUB_ARCHIVED" } };
    }

    const [updated] = await tx
      .update(clubs)
      .set({ name: input.name.trim(), updatedAt: new Date() })
      .where(eq(clubs.id, input.clubId))
      .returning({ id: clubs.id, name: clubs.name });

    return { success: true, data: updated };
  });
}

export function deleteClubPermanently(
  db: ClubLifecycleDb,
  userId: string,
  input: DeleteClubPermanentlyInput,
): Promise<ActionResult<{ deletedClubId: number }>> {
  return runOwnerClubMutation(db, input.clubId, userId, async (tx, locked) => {
    if (input.confirmName.trim() !== locked.name) {
      return { success: false, error: { code: "CLUB_NAME_MISMATCH" } };
    }

    const facts = await collectClubFacts(
      tx,
      input.clubId,
      locked.archivedAt !== null,
    );
    const decision = evaluateClubClosure(facts);
    if (!decision.canDelete) {
      return {
        success: false,
        error: {
          code:
            decision.deleteBlockReason === "ALREADY_ARCHIVED"
              ? "CLUB_ARCHIVED"
              : "CLUB_HAS_HISTORY",
        },
      };
    }

    await tx.delete(clubs).where(eq(clubs.id, input.clubId));

    return { success: true, data: { deletedClubId: input.clubId } };
  });
}

export function archiveClub(
  db: ClubLifecycleDb,
  userId: string,
  input: ClubIdScopeInput,
): Promise<ActionResult<{ archivedAt: string }>> {
  return runOwnerClubMutation(db, input.clubId, userId, async (tx, locked) => {
    if (locked.archivedAt !== null) {
      return { success: false, error: { code: "CLUB_ARCHIVED" } };
    }

    const now = new Date();
    await tx
      .update(clubOwnershipTransfers)
      .set({ status: "cancelled", resolvedAt: now })
      .where(
        and(
          eq(clubOwnershipTransfers.clubId, input.clubId),
          eq(clubOwnershipTransfers.status, "pending"),
        ),
      );

    await tx
      .update(clubs)
      .set({ archivedAt: now, updatedAt: now })
      .where(eq(clubs.id, input.clubId));

    await tx.insert(clubAuditEvents).values({
      clubId: input.clubId,
      actorUserId: userId,
      subjectUserId: userId,
      type: "club_archived",
      payload: {},
    });

    return { success: true, data: { archivedAt: now.toISOString() } };
  });
}

export function reactivateClub(
  db: ClubLifecycleDb,
  userId: string,
  input: ClubIdScopeInput,
): Promise<ActionResult<{ clubId: number }>> {
  return runOwnerClubMutation(db, input.clubId, userId, async (tx, locked) => {
    if (locked.archivedAt === null) {
      return { success: false, error: { code: "CLUB_NOT_ARCHIVED" } };
    }

    const now = new Date();
    await tx
      .update(clubs)
      .set({ archivedAt: null, updatedAt: now })
      .where(eq(clubs.id, input.clubId));

    await tx.insert(clubAuditEvents).values({
      clubId: input.clubId,
      actorUserId: userId,
      subjectUserId: userId,
      type: "club_reactivated",
      payload: {},
    });

    return { success: true, data: { clubId: input.clubId } };
  });
}

export async function listMyArchivedClubs(
  db: ClubLifecycleDb,
  userId: string,
): Promise<ActionResult<ArchivedClubSummary[]>> {
  const rows = await db
    .select({
      id: clubs.id,
      name: clubs.name,
      ownerId: clubs.ownerId,
      role: clubMembers.role,
      archivedAt: clubs.archivedAt,
    })
    .from(clubMembers)
    .innerJoin(clubs, eq(clubs.id, clubMembers.clubId))
    .where(and(eq(clubMembers.userId, userId), isNotNull(clubs.archivedAt)))
    .orderBy(asc(clubs.name));

  return {
    success: true,
    data: rows.flatMap(row =>
      row.archivedAt
        ? [
            {
              id: row.id,
              name: row.name,
              isOwner: row.ownerId === userId,
              role: row.role,
              archivedAt: row.archivedAt.toISOString(),
            },
          ]
        : [],
    ),
  };
}
