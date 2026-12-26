"use server";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PLAN_LIMITS } from "@/constants/plans";
import { db } from "@/db/client";
import { getCredentialAttendance } from "@/db/queries/athlete-credential";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import {
  playerRatings,
  players,
  profile as profileTable,
  session,
  teamCategories,
  teamCategoryAssignments,
  teamMembers,
  teamStaff,
  teams,
  user as userTable,
} from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { trackServerEvent } from "@/lib/analytics-server";
import { matchesAthleteParam } from "@/lib/athlete-slug";
import { sortByTeamMemberFirst } from "@/lib/attendance-sorting";
import { sendEmail } from "@/lib/email";
import { canCreateTeam, normalizePlanTier } from "@/lib/plan-limits";
import { getTeamOwnerPlan, hasRosterCapacity } from "@/lib/plan-usage";
import { extractAthleteProfileDetails } from "@/lib/profile-details";
import { insertRosterMember } from "@/lib/roster";
import { isStaffTitle, type StaffTitle } from "@/lib/staff-permissions";
import {
  can,
  canViewTeam,
  getTeamAccess,
  isTeamArchived,
  isTeamOwner,
} from "@/lib/team-authz";
import { listMyTeamSummaries } from "@/lib/team-summaries";
import type { PreferredFoot } from "@/schemas/profile.schema";
import {
  addPlayerToRosterSchema,
  createTeamSchema,
  removePlayerFromRosterSchema,
} from "@/schemas/teams.schema";
import type { PlayerSkillSnapshot } from "@/types/teams";

export interface SquadMember {
  id: string;
  name: string;
  email: string | null;
  image: string | null;
  position: string | null;
  role: string;
  status: "confirmed" | "reserve" | "pending" | "refused" | "new";
  isVerified: boolean | null;
  nationality?: string | null;
  createdAt: Date | null;
  /** Stats reais ainda não disponíveis — null até Fase 2 */
  goals: number | null;
  assists: number | null;
  rating: number | null;
  games: number | null;
  /** Overall da auto-avaliação (1–10), null se o atleta ainda não se avaliou. */
  selfRating: number | null;
  /** Self-assessed attributes (1–10); null until the athlete rates themselves. */
  skills: PlayerSkillSnapshot | null;
  isTeamOwner?: boolean;
  isTeamStaff?: boolean;
  isTeamMember?: boolean;
}

/** Roster row as listed in the Plantel, with the member's team ownership and staff title. */
export interface SquadListMember extends SquadMember {
  isRegistered: boolean;
  canInvite: boolean;
  shirtNumber?: number | null;
  /** Whether this registered athlete is also the team owner. */
  isTeamOwner: boolean;
  /** Staff title when this registered athlete is also team staff. */
  staffTitle: StaffTitle | null;
}

/** Athlete profile plus the target's team role (owner / staff title). */
export interface AthleteSkills {
  finishing: number;
  defense: number;
  passing: number;
  pace: number;
  physical: number;
  technique: number;
  goalkeeping: number | null;
  secondaryPosition: string | null;
}

export interface AthleteProfile extends SquadMember {
  isRegistered: boolean;
  streak?: number | null;
  isTeamOwner: boolean;
  staffTitle: StaffTitle | null;
  bio?: string | null;
  birthDate?: string | null;
  preferredFoot?: PreferredFoot | null;
  shirtNumber?: number | null;
  /** Self-assessed skills (1–10); null until the athlete rates themselves. */
  skills: AthleteSkills | null;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export const createTeam = withAuthAction(
  createTeamSchema.extend({ expectedAccountId: z.string().min(1).optional() }),
  async (user, { expectedAccountId, ...data }) => {
    if (expectedAccountId && expectedAccountId !== user.id)
      return { success: false as const, error: { code: "UNAUTHORIZED" } };
    const result = await db.transaction(async tx => {
      // Transfer acceptance locks the same account before counting active teams.
      const [userRecord] = await tx
        .select({ planTier: userTable.planTier })
        .from(userTable)
        .where(eq(userTable.id, user.id))
        .for("no key update");

      const planTier = normalizePlanTier(userRecord?.planTier);

      const [{ teamCount }] = await tx
        .select({ teamCount: sql<number>`count(*)::int` })
        .from(teams)
        .where(and(eq(teams.ownerId, user.id), isNull(teams.archivedAt)));

      if (!canCreateTeam(planTier, teamCount)) {
        return {
          success: false as const,
          error: { code: "PLAN_LIMIT_REACHED" },
        };
      }

      const existingName = await tx.query.teams.findFirst({
        where: eq(teams.name, data.name.trim()),
      });

      if (existingName) {
        return {
          success: false as const,
          error: { code: "TEAM_NAME_ALREADY_EXISTS" },
        };
      }

      const existingSlug = await tx.query.teams.findFirst({
        where: eq(teams.slug, data.slug.trim()),
      });

      if (existingSlug) {
        return {
          success: false as const,
          error: { code: "TEAM_SLUG_ALREADY_EXISTS" },
        };
      }

      const { categoryIds, ...teamFields } = data;
      const uniqueCategoryIds = categoryIds
        ? Array.from(new Set(categoryIds))
        : [];

      const matchedCategories = uniqueCategoryIds.length
        ? await tx
            .select({ id: teamCategories.id, name: teamCategories.name })
            .from(teamCategories)
            .where(inArray(teamCategories.id, uniqueCategoryIds))
        : [];

      if (matchedCategories.length !== uniqueCategoryIds.length) {
        return { success: false as const, error: { code: "INVALID_CATEGORY" } };
      }

      const categorySummary = matchedCategories.length
        ? matchedCategories.map(c => c.name).join(", ")
        : teamFields.category.trim() || null;

      const [team] = await tx
        .insert(teams)
        .values({
          ...teamFields,
          category: categorySummary,
          ownerId: user.id,
        })
        .returning();

      if (uniqueCategoryIds.length > 0) {
        await tx.insert(teamCategoryAssignments).values(
          uniqueCategoryIds.map(categoryId => ({
            teamId: team.id,
            categoryId,
          })),
        );
      }

      // Ownership lives in `teams.owner_id`; the owner joins the roster only
      // by opting in (`setMyAthleteStatus`).
      await tx
        .update(session)
        .set({ teamId: team.id, updatedAt: new Date() })
        .where(eq(session.userId, user.id));

      return { success: true as const, team, planTier };
    });
    if (!result.success) return result;
    const { team, planTier } = result;
    await trackServerEvent(user.id, "team_created", {
      team_id: team.id,
      plan_tier: planTier,
    });

    // The arena layout derives the team gate on the server; refresh it so
    // client navigation stops prompting the captain to create a team.
    revalidatePath("/arena", "layout");

    return { success: true, data: team };
  },
);

export const addPlayerToRoster = withAuthAction(
  addPlayerToRosterSchema,
  async (user, data) => {
    const email = data.email.toLowerCase().trim();
    const teamId = data.teamId;

    if (!teamId) {
      return { success: false, error: { code: "TEAM_REQUIRED" } };
    }

    const result = await db.transaction(async tx => {
      await lockTeamForWrite(tx, teamId);
      if (!(await can(user.id, teamId, "roster.manage", tx))) {
        return { success: false, error: { code: "FORBIDDEN" } } as const;
      }
      if (await isTeamArchived(teamId, tx)) {
        return { success: false, error: { code: "TEAM_ARCHIVED" } } as const;
      }
      if (!(await hasRosterCapacity(teamId, tx))) {
        return {
          success: false,
          error: { code: "PLAYER_LIMIT_REACHED" },
        } as const;
      }

      const account = await tx.query.user.findFirst({
        where: eq(userTable.email, email),
        columns: { id: true, name: true },
      });
      if (account) {
        const member = await tx.query.teamMembers.findFirst({
          where: and(
            eq(teamMembers.teamId, teamId),
            eq(teamMembers.playerId, account.id),
          ),
          columns: { id: true },
        });
        if (member) {
          return {
            success: false,
            error: { code: "PLAYER_ALREADY_IN_TEAM" },
          } as const;
        }
        await insertRosterMember(tx, teamId, account.id, data.position);
        return { success: true, data: account, existing: true } as const;
      }

      const invite = await tx.query.players.findFirst({
        where: eq(players.email, email),
        columns: { teamId: true },
      });
      if (invite) {
        const code =
          invite.teamId === teamId
            ? "PLAYER_ALREADY_INVITED_TO_TEAM"
            : "PLAYER_ALREADY_INVITED_ELSEWHERE";
        return { success: false, error: { code } } as const;
      }
      const [created] = await tx
        .insert(players)
        .values({
          id: crypto.randomUUID(),
          displayName: data.name.trim(),
          email,
          position: data.position || null,
          experience: data.experience,
          invitedByManagerId: user.id,
          teamId,
        })
        .returning({ id: players.id, name: players.displayName });
      return { success: true, data: created, existing: false } as const;
    });

    if (!result.success) return result;
    await trackServerEvent(user.id, "player_invited", {
      team_id: teamId,
      is_existing_user: result.existing,
      player_position: data.position ?? null,
    });
    return { success: true, data: result.data };
  },
);

export const getMyTeams = withAuthAction(z.any(), async user => {
  // Owned ∪ staff ∪ roster. `canManage`, `permissions` and `membershipRole`
  // are presentation-only: every mutation authorizes server-side via
  // `can()` / `isTeamOwner()` — never trust these flags from the client.
  const myTeams = await listMyTeamSummaries(user.id);
  return { success: true, data: myTeams };
});

export const switchActiveTeam = withAuthAction(
  z.object({
    teamId: z.number(),
    expectedAccountId: z.string().min(1).optional(),
  }),
  async (user, { teamId, expectedAccountId }) => {
    if (expectedAccountId && expectedAccountId !== user.id)
      return { success: false as const, error: { code: "UNAUTHORIZED" } };
    const canAccessTeam = await canViewTeam(user.id, teamId);
    if (!canAccessTeam) {
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    }
    if (await isTeamArchived(teamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    await db
      .update(session)
      .set({ teamId, updatedAt: new Date() })
      .where(eq(session.userId, user.id));

    await trackServerEvent(user.id, "team_switched", { team_id: teamId });
    revalidatePath("/arena", "layout");

    return { success: true, data: { teamId } };
  },
);

export const removePlayerFromRoster = withAuthAction(
  removePlayerFromRosterSchema,
  async (user, { teamId, playerId }) =>
    db.transaction(async tx => {
      await lockTeamForWrite(tx, teamId);
      if (!(await can(user.id, teamId, "roster.manage", tx))) {
        return { success: false as const, error: { code: "FORBIDDEN" } };
      }

      if (await isTeamArchived(teamId, tx)) {
        return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
      }

      // Only owners can remove staff from the roster. Owners opt out themselves.
      const target = await getTeamAccess(playerId, teamId, tx);
      if (target.isOwner) {
        return {
          success: false as const,
          error: { code: "CANNOT_MODIFY_OWNER" },
        };
      }
      if (target.staff && !(await isTeamOwner(user.id, teamId, tx))) {
        return { success: false as const, error: { code: "FORBIDDEN" } };
      }

      const member = await tx.query.teamMembers.findFirst({
        where: and(
          eq(teamMembers.teamId, teamId),
          eq(teamMembers.playerId, playerId),
        ),
      });

      if (member) {
        await tx
          .delete(teamMembers)
          .where(
            and(
              eq(teamMembers.teamId, teamId),
              eq(teamMembers.playerId, playerId),
            ),
          );

        return { success: true as const, data: { removed: true } };
      }

      const invitedPlayer = await tx.query.players.findFirst({
        where: and(
          eq(players.teamId, teamId),
          eq(players.id, playerId),
          isNull(players.userId),
        ),
      });

      if (invitedPlayer) {
        await tx
          .delete(players)
          .where(
            and(
              eq(players.teamId, teamId),
              eq(players.id, playerId),
              isNull(players.userId),
            ),
          );

        return { success: true as const, data: { removed: true } };
      }

      return { success: false as const, error: { code: "PLAYER_NOT_IN_TEAM" } };
    }),
);

export const getRosterLimits = withAuthAction(
  z.object({ teamId: z.number().int().positive() }),
  async (user, { teamId }) => {
    if (!(await can(user.id, teamId, "roster.manage")))
      return { success: false, error: { code: "FORBIDDEN" } };
    const plan = await getTeamOwnerPlan(teamId);
    if (!plan) return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    const { maxPlayersPerTeam, maxEmailsPerMonth } = PLAN_LIMITS[plan.planTier];
    return {
      success: true,
      data: {
        maxPlayersPerTeam,
        maxEmailsPerMonth:
          plan.planTier === "champion" ? null : maxEmailsPerMonth,
      },
    };
  },
);

export const getTeamSquad = withAuthAction(
  z.object({ teamId: z.number() }),
  async (user, { teamId }) => {
    const canAccessTeam = await canViewTeam(user.id, teamId);
    if (!canAccessTeam) {
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    }

    const showContacts = await can(user.id, teamId, "roster.manage");
    const registeredMembers = await db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
        image: userTable.image,
        position: teamMembers.position,
        role: teamMembers.role,
        status: teamMembers.status,
        isVerified: userTable.emailVerified,
        nationality: sql<string | null>`null`,
        createdAt: userTable.createdAt,
      })
      .from(teamMembers)
      .innerJoin(userTable, eq(teamMembers.playerId, userTable.id))
      .where(eq(teamMembers.teamId, teamId));

    const invitedPlayers = await db
      .select({
        id: players.id,
        name: players.displayName,
        email: players.email,
        image: sql<string | null>`null`,
        position: players.position,
        role: sql<string>`'player'`,
        status: sql<string>`'new'`,
        isVerified: sql<boolean>`false`,
        nationality: sql<string | null>`null`,
        createdAt: players.createdAt,
      })
      .from(players)
      .where(and(eq(players.teamId, teamId), isNull(players.userId)));

    const squad = [...registeredMembers, ...invitedPlayers];

    // Auto-avaliação (overall + posição principal), dono da equipa e ficha personalizada dos membros registados.
    const memberIds = registeredMembers.map(m => m.id);
    const [teamRows, ratingRows, staffRows, profileRows] = await Promise.all([
      db
        .select({ ownerId: teams.ownerId })
        .from(teams)
        .where(eq(teams.id, teamId)),
      memberIds.length
        ? db
            .select({
              userId: playerRatings.userId,
              overall: playerRatings.overall,
              primaryPosition: playerRatings.primaryPosition,
              finishing: playerRatings.finishing,
              defense: playerRatings.defense,
              passing: playerRatings.passing,
              pace: playerRatings.pace,
              physical: playerRatings.physical,
              technique: playerRatings.technique,
              goalkeeping: playerRatings.goalkeeping,
            })
            .from(playerRatings)
            .where(inArray(playerRatings.userId, memberIds))
        : Promise.resolve([]),
      db
        .select({ userId: teamStaff.userId, title: teamStaff.title })
        .from(teamStaff)
        .where(eq(teamStaff.teamId, teamId)),
      memberIds.length
        ? Promise.resolve(
            db
              .select({
                userId: profileTable.userId,
                customFields: profileTable.customFields,
              })
              .from(profileTable)
              .where(inArray(profileTable.userId, memberIds)),
          ).catch(() => [])
        : Promise.resolve([]),
    ]);
    const ratingMap = new Map(ratingRows.map(r => [r.userId, r]));
    const profileDetailsMap = new Map(
      profileRows.map(r => [
        r.userId,
        extractAthleteProfileDetails(r.customFields),
      ]),
    );
    const staffTitleMap = new Map<string, StaffTitle>(
      staffRows.map(row => [
        row.userId,
        isStaffTitle(row.title) ? row.title : "other",
      ]),
    );
    const ownerId = teamRows[0]?.ownerId ?? null;
    const registeredIds = new Set(memberIds);

    // Stats reais de jogo (goals/assists/rating/games) serão calculados na
    // Fase 2. Por agora retornamos null para não mostrar valores falsos na UI.
    const formattedSquad = squad.map(member => {
      const selfAssessment = ratingMap.get(member.id);
      const details = profileDetailsMap.get(member.id);
      const staffTitle = registeredIds.has(member.id)
        ? (staffTitleMap.get(member.id) ?? null)
        : null;
      const isTeamOwner = Boolean(ownerId && member.id === ownerId);
      const isTeamStaff = staffTitle !== null;
      return {
        ...member,
        isRegistered: registeredIds.has(member.id),
        canInvite: registeredIds.has(member.id) || !!member.email,
        email: showContacts ? member.email : null,
        nationality: details?.nationality ?? member.nationality ?? null,
        shirtNumber: details?.shirtNumber ?? null,
        position: member.position ?? selfAssessment?.primaryPosition ?? null,
        selfRating: selfAssessment?.overall ?? null,
        skills: selfAssessment
          ? {
              finishing: selfAssessment.finishing,
              defense: selfAssessment.defense,
              passing: selfAssessment.passing,
              pace: selfAssessment.pace,
              physical: selfAssessment.physical,
              technique: selfAssessment.technique,
              goalkeeping: selfAssessment.goalkeeping,
            }
          : null,
        staffTitle,
        isTeamOwner,
        isTeamStaff,
        isTeamMember:
          isTeamOwner || isTeamStaff || registeredIds.has(member.id),
        goals: null,
        assists: null,
        rating: null,
        games: null,
      };
    });

    return {
      success: true,
      data: sortByTeamMemberFirst(formattedSquad) as SquadListMember[],
    };
  },
);

export const getAthleteProfile = withAuthAction(
  z.object({ playerId: z.string(), teamId: z.number() }),
  async (user, { playerId: playerParam, teamId }) => {
    const canAccessTeam = await canViewTeam(user.id, teamId);
    if (!canAccessTeam) {
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    }

    // The route carries a slug (`andre-pinto-1k9x2ab`) or, for old links, the raw id.
    const roster = await db
      .select({ playerId: teamMembers.playerId })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, teamId));
    const playerId =
      roster.find(member => member.playerId === playerParam)?.playerId ??
      roster.find(member => matchesAthleteParam(playerParam, member.playerId))
        ?.playerId ??
      playerParam;

    const showContact = await can(user.id, teamId, "roster.manage");
    const [athlete] = await db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
        image: userTable.image,
        position: teamMembers.position,
        role: teamMembers.role,
        status: teamMembers.status,
        isVerified: userTable.emailVerified,
        nationality: sql<string | null>`null`,
        createdAt: teamMembers.createdAt,
      })
      .from(teamMembers)
      .innerJoin(userTable, eq(teamMembers.playerId, userTable.id))
      .where(
        and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, playerId)),
      )
      .limit(1);

    if (athlete) {
      const [stats, selfAssessment, targetAccess, profileRow] =
        await Promise.all([
          getCredentialAttendance(teamId, { playerId }),
          db
            .select({
              overall: playerRatings.overall,
              primaryPosition: playerRatings.primaryPosition,
              secondaryPosition: playerRatings.secondaryPosition,
              finishing: playerRatings.finishing,
              defense: playerRatings.defense,
              passing: playerRatings.passing,
              pace: playerRatings.pace,
              physical: playerRatings.physical,
              technique: playerRatings.technique,
              goalkeeping: playerRatings.goalkeeping,
            })
            .from(playerRatings)
            .where(eq(playerRatings.userId, playerId))
            .limit(1)
            .then(rows => rows[0]),
          getTeamAccess(playerId, teamId),
          Promise.resolve(
            db
              .select({ customFields: profileTable.customFields })
              .from(profileTable)
              .where(eq(profileTable.userId, playerId))
              .limit(1),
          )
            .then(rows => rows[0])
            .catch(() => undefined),
        ]);

      const details = extractAthleteProfileDetails(profileRow?.customFields);

      return {
        success: true,
        data: {
          ...athlete,
          nationality: details.nationality ?? athlete.nationality ?? null,
          bio: details.bio ?? null,
          birthDate: details.birthDate ?? null,
          preferredFoot: details.preferredFoot ?? null,
          shirtNumber: details.shirtNumber ?? null,
          isTeamOwner: targetAccess.isOwner,
          staffTitle: targetAccess.staff?.title ?? null,
          email: showContact ? athlete.email : null,
          isRegistered: true,
          position: athlete.position ?? selfAssessment?.primaryPosition ?? null,
          selfRating: selfAssessment?.overall ?? null,
          skills: selfAssessment
            ? {
                finishing: selfAssessment.finishing,
                defense: selfAssessment.defense,
                passing: selfAssessment.passing,
                pace: selfAssessment.pace,
                physical: selfAssessment.physical,
                technique: selfAssessment.technique,
                goalkeeping: selfAssessment.goalkeeping,
                secondaryPosition: selfAssessment.secondaryPosition,
              }
            : null,
          // Stats reais serão calculados na Fase 2 — não mostrar valores falsos
          rating: null,
          goals: null,
          assists: null,
          ...stats,
        } as AthleteProfile,
      };
    }

    const invites = await db
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.teamId, teamId), isNull(players.userId)));
    const guestId =
      invites.find(row => row.id === playerParam)?.id ??
      invites.find(row => matchesAthleteParam(playerParam, row.id))?.id;
    if (!guestId)
      return { success: false, error: { code: "ATHLETE_NOT_FOUND" } };
    const [guest] = await db
      .select({
        id: players.id,
        name: players.displayName,
        email: players.email,
        image: sql<string | null>`null`,
        position: players.position,
        role: sql<string>`'player'`,
        status: sql<string>`'new'`,
        isVerified: sql<boolean>`false`,
        createdAt: players.createdAt,
      })
      .from(players)
      .where(
        and(
          eq(players.teamId, teamId),
          eq(players.id, guestId),
          isNull(players.userId),
        ),
      )
      .limit(1);

    if (!guest) {
      return { success: false, error: { code: "ATHLETE_NOT_FOUND" } };
    }

    const stats = guest.email
      ? await getCredentialAttendance(teamId, { guestEmail: guest.email })
      : { games: null, streak: null };

    return {
      success: true,
      data: {
        ...guest,
        email: showContact ? guest.email : null,
        isRegistered: false,
        isVerified: false,
        selfRating: null,
        rating: null,
        goals: null,
        assists: null,
        ...stats,
        isTeamOwner: false,
        staffTitle: null,
        skills: null,
      } as AthleteProfile,
    };
  },
);

export const getUserPlanTier = withAuthAction(z.any(), async user => {
  const [userRecord] = await db
    .select({ planTier: userTable.planTier })
    .from(userTable)
    .where(eq(userTable.id, user.id))
    .limit(1);

  const planTier = normalizePlanTier(userRecord?.planTier);

  const [{ teamCount }] = await db
    .select({ teamCount: sql<number>`count(*)::int` })
    .from(teams)
    .where(and(eq(teams.ownerId, user.id), isNull(teams.archivedAt)));

  return {
    success: true,
    data: {
      planTier,
      teamCount,
      canCreateTeam: canCreateTeam(planTier, teamCount),
    },
  };
});

export const sendRosterPlayerEmail = withAuthAction(
  z.object({
    teamId: z.number(),
    playerId: z.string(),
    subject: z.string().min(3).max(120),
    message: z.string().min(5).max(2000),
  }),
  async (user, { teamId, playerId, subject, message }) => {
    if (!(await can(user.id, teamId, "roster.manage"))) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }

    if (await isTeamArchived(teamId)) {
      return { success: false, error: { code: "TEAM_ARCHIVED" } };
    }

    const [registered] = await db
      .select({
        email: userTable.email,
        name: userTable.name,
      })
      .from(teamMembers)
      .innerJoin(userTable, eq(teamMembers.playerId, userTable.id))
      .where(
        and(eq(teamMembers.teamId, teamId), eq(teamMembers.playerId, playerId)),
      )
      .limit(1);

    const invited = registered
      ? null
      : await db.query.players.findFirst({
          where: and(
            eq(players.teamId, teamId),
            eq(players.id, playerId),
            isNull(players.userId),
          ),
        });

    const to = registered?.email ?? invited?.email ?? null;
    const name = registered?.name ?? invited?.displayName ?? "Atleta";

    if (!to) {
      return { success: false, error: { code: "EMAIL_NOT_AVAILABLE" } };
    }

    const result = await sendEmail({
      to,
      subject,
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.55;color:#111827">
          <p>Olá ${escapeHtml(name)},</p>
          <p>${escapeHtml(message).replace(/\n/g, "<br />")}</p>
          <p style="margin-top:24px;color:#6b7280;font-size:12px">Mensagem enviada através do JogaBola.</p>
        </div>
      `,
    });

    if (!result.success) {
      return { success: false, error: { code: "EMAIL_SEND_FAILED" } };
    }

    return { success: true, data: { sent: true } };
  },
);
