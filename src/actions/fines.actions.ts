"use server";

import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { db } from "@/db/client";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import { fines, matchSessions, notifications, teams, user } from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { isEnabled } from "@/lib/features";
import type { NotificationParams } from "@/lib/notification-text";
import { isTeamOwner } from "@/lib/team-authz";

const team = z.object({ teamId: z.number().int().positive() });

export const getTeamFinePolicy = withAuthAction(
  team,
  async (currentUser, { teamId }) => {
    const [settings] = await db
      .select({ name: teams.name, amount: teams.cancellationFineCents })
      .from(teams)
      .where(
        and(
          eq(teams.id, teamId),
          eq(teams.ownerId, currentUser.id),
          isNull(teams.archivedAt),
        ),
      )
      .limit(1);
    if (!settings || !isEnabled("fines"))
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    const pending = await db
      .select({
        id: fines.id,
        name: user.name,
        event: matchSessions.title,
        amount: fines.amountCents,
        currency: fines.currency,
      })
      .from(fines)
      .innerJoin(matchSessions, eq(matchSessions.id, fines.matchSessionId))
      .innerJoin(user, eq(user.id, fines.playerId))
      .innerJoin(teams, eq(teams.id, matchSessions.teamId))
      .where(
        and(
          eq(teams.id, teamId),
          eq(teams.ownerId, currentUser.id),
          eq(fines.status, "pending"),
        ),
      )
      .orderBy(desc(fines.id));
    return { success: true, data: { ...settings, pending } };
  },
);

export const setTeamFinePolicy = withAuthAction(
  team.extend({ amount: z.number().int().min(0).max(2147483647) }),
  async (currentUser, { teamId, amount }) => {
    if (!isEnabled("fines"))
      return { success: false, error: { code: "FORBIDDEN" } };
    const [updated] = await db
      .update(teams)
      .set({ cancellationFineCents: amount, updatedAt: new Date() })
      .where(
        and(
          eq(teams.id, teamId),
          eq(teams.ownerId, currentUser.id),
          isNull(teams.archivedAt),
        ),
      )
      .returning({ id: teams.id });
    if (!updated) return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    revalidatePath("/arena/team/fines");
    revalidatePath("/event/[id]", "page");
    return { success: true, data: amount };
  },
);

export const waiveTeamFine = withAuthAction(
  team.extend({ fineId: z.number().int().positive() }),
  async (currentUser, { teamId, fineId }) => {
    const t = await getTranslations("notificationsPage.text");
    const waived = await db.transaction(async tx => {
      await lockTeamForWrite(tx, teamId);
      if (!(await isTeamOwner(currentUser.id, teamId, tx))) return false;
      const [active] = await tx
        .select({ id: teams.id })
        .from(teams)
        .where(and(eq(teams.id, teamId), isNull(teams.archivedAt)))
        .limit(1);
      if (!active) return false;
      const [updated] = await tx
        .update(fines)
        .set({ status: "waived", updatedAt: new Date() })
        .where(
          and(
            eq(fines.id, fineId),
            eq(fines.status, "pending"),
            inArray(
              fines.matchSessionId,
              tx
                .select({ id: matchSessions.id })
                .from(matchSessions)
                .where(eq(matchSessions.teamId, teamId)),
            ),
          ),
        )
        .returning({
          id: fines.id,
          playerId: fines.playerId,
          eventId: fines.matchSessionId,
        });
      if (!updated) return false;
      if (updated.eventId === null) return true;
      const [event] = await tx
        .select({ title: matchSessions.title })
        .from(matchSessions)
        .where(eq(matchSessions.id, updated.eventId));
      const params: NotificationParams = { title: event.title };
      await tx
        .insert(notifications)
        .values({
          userId: updated.playerId,
          type: "fine_waived",
          title: t("fineWaivedTitle"),
          message: t("fineWaivedBody", { title: event.title }),
          dedupeKey: `fine:${updated.id}:waived`,
          metadata: { eventId: updated.eventId, teamId, params },
        })
        .onConflictDoNothing();
      return true;
    });
    if (!waived) return { success: false, error: { code: "FORBIDDEN" } };
    revalidatePath("/arena/team/fines");
    return { success: true, data: null };
  },
);
