"use server";

import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { matchSessions, user as userTable } from "@/db/schema";
import { eventNotices } from "@/db/schema/notices";
import { getAuthUser } from "@/lib/action-helpers";
import { classifyErrorSafely } from "@/lib/safe-error";
import { canReadSharedEvent } from "@/lib/shared-event-access";
import { can, isTeamArchived } from "@/lib/team-authz";

export async function getEventNotices(
  matchSessionId: number,
  shareToken?: string,
) {
  try {
    const event = await db.query.matchSessions.findFirst({
      where: eq(matchSessions.id, matchSessionId),
      columns: { id: true, teamId: true, rosterOnly: true, shareToken: true },
    });

    if (!event || !(await canReadSharedEvent(event, shareToken))) {
      return { success: false as const, error: "EVENT_NOT_FOUND" };
    }

    const rows = await db
      .select({
        id: eventNotices.id,
        message: eventNotices.message,
        type: eventNotices.type,
        createdAt: eventNotices.createdAt,
        author: {
          name: userTable.name,
          image: userTable.image,
        },
      })
      .from(eventNotices)
      .leftJoin(userTable, eq(eventNotices.authorId, userTable.id))
      .where(eq(eventNotices.matchSessionId, matchSessionId))
      .orderBy(desc(eventNotices.createdAt));

    return { success: true as const, data: rows };
  } catch (error) {
    console.error("event_notice_read_failed", classifyErrorSafely(error));
    return { success: false as const, error: "Erro ao carregar avisos" };
  }
}

export async function createEventNotice(input: {
  matchSessionId: number;
  message: string;
  type?: string;
}) {
  const user = await getAuthUser();
  if (!user) return { success: false as const, error: "Não autenticado" };

  try {
    const event = await db.query.matchSessions.findFirst({
      where: eq(matchSessions.id, input.matchSessionId),
      columns: { teamId: true },
    });

    if (!event)
      return { success: false as const, error: "Evento não encontrado" };

    const canManage = await can(user.id, event.teamId, "communication.manage");
    if (!canManage) return { success: false as const, error: "Sem permissão" };
    if (await isTeamArchived(event.teamId)) {
      return { success: false as const, error: "Equipa arquivada" };
    }

    const [notice] = await db
      .insert(eventNotices)
      .values({
        matchSessionId: input.matchSessionId,
        authorId: user.id,
        message: input.message,
        type: input.type || "info",
      })
      .returning();

    revalidatePath(`/event/${input.matchSessionId}`);
    revalidatePath(`/arena/events/${input.matchSessionId}`);

    return { success: true as const, data: notice };
  } catch (error) {
    console.error("[createEventNotice]", classifyErrorSafely(error));
    return { success: false as const, error: "Erro ao criar aviso" };
  }
}

export async function deleteEventNotice(noticeId: number) {
  const user = await getAuthUser();
  if (!user) return { success: false as const, error: "Não autenticado" };

  try {
    const notice = await db.query.eventNotices.findFirst({
      where: eq(eventNotices.id, noticeId),
    });

    if (!notice)
      return { success: false as const, error: "Aviso não encontrado" };

    const event = await db.query.matchSessions.findFirst({
      where: eq(matchSessions.id, notice.matchSessionId),
      columns: { teamId: true },
    });
    if (event && (await isTeamArchived(event.teamId))) {
      return { success: false as const, error: "Equipa arquivada" };
    }

    if (notice.authorId !== user.id) {
      // Also allow team owner to delete
      const canManage = event
        ? await can(user.id, event.teamId, "communication.manage")
        : false;
      if (!canManage)
        return { success: false as const, error: "Sem permissão" };
    }

    await db.delete(eventNotices).where(eq(eventNotices.id, noticeId));

    revalidatePath(`/event/${notice.matchSessionId}`);
    revalidatePath(`/arena/events/${notice.matchSessionId}`);

    return { success: true as const };
  } catch (error) {
    console.error("[deleteEventNotice]", classifyErrorSafely(error));
    return { success: false as const, error: "Erro ao eliminar aviso" };
  }
}
