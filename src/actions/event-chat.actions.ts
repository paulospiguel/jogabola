"use server";

import { and, desc, eq, isNull } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { db } from "@/db/client";
import { eventMessages, matchSessions, user } from "@/db/schema";
import {
  EVENT_CHAT_MESSAGE_EVENT,
  eventChannelName,
  getAblyRest,
  isChatRealtimeConfigured,
} from "@/lib/ably";
import { getAuthUser } from "@/lib/action-helpers";
import {
  canParticipateInChat,
  isEventTeamArchived,
} from "@/lib/event-chat-access";
import { classifyErrorSafely } from "@/lib/safe-error";
import { can } from "@/lib/team-authz";

export interface ChatMessage {
  id: number;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
  deletedAt?: string | null;
  censoredAt?: string | null;
}

/** Chat moderation: team owner or staff with `events.manage` on the event team. */
async function canModerateEventChat(
  eventId: number,
  userId: string,
): Promise<boolean> {
  const event = await db.query.matchSessions.findFirst({
    columns: { teamId: true },
    where: eq(matchSessions.id, eventId),
  });
  if (!event) return false;
  return can(userId, event.teamId, "events.manage");
}

// Only signal a change. Reading content always requires a fresh access check.
async function notifyChatChanged(eventId: number) {
  if (!isChatRealtimeConfigured()) return;
  try {
    await getAblyRest()
      .channels.get(eventChannelName(eventId))
      .publish(EVENT_CHAT_MESSAGE_EVENT, null);
  } catch (error) {
    // Committed changes stay successful even during a provider outage.
    console.error("event-chat: publish failed", classifyErrorSafely(error));
  }
}

export async function getEventMessages(eventId: number) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const allowed = await canParticipateInChat(eventId, authUser.id);
  if (!allowed) {
    return { success: false as const, error: { code: "FORBIDDEN" } };
  }
  if (await isEventTeamArchived(eventId)) {
    return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
  }

  const rows = await db
    .select({
      id: eventMessages.id,
      authorId: eventMessages.authorId,
      authorName: user.name,
      text: eventMessages.text,
      createdAt: eventMessages.createdAt,
      deletedAt: eventMessages.deletedAt,
      censoredAt: eventMessages.censoredAt,
    })
    .from(eventMessages)
    .leftJoin(user, eq(eventMessages.authorId, user.id))
    .where(
      and(
        eq(eventMessages.matchSessionId, eventId),
        isNull(eventMessages.deletedAt),
      ),
    )
    .orderBy(desc(eventMessages.createdAt), desc(eventMessages.id))
    .limit(100);

  const t = await getTranslations("callupWorkflow");
  const data: ChatMessage[] = rows.reverse().map(r => ({
    id: r.id,
    authorId: r.authorId,
    authorName: r.authorName || t("unnamedAthlete"),
    text: r.censoredAt ? "" : r.text,
    createdAt: (r.createdAt ?? new Date()).toISOString(),
    deletedAt: r.deletedAt?.toISOString() ?? null,
    censoredAt: r.censoredAt?.toISOString() ?? null,
  }));

  return { success: true as const, data };
}

export async function sendEventMessage(eventId: number, text: string) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const trimmed = text.trim();
  if (!trimmed) {
    return { success: false as const, error: { code: "EMPTY_MESSAGE" } };
  }
  if (trimmed.length > 2000) {
    return { success: false as const, error: { code: "MESSAGE_TOO_LONG" } };
  }

  const allowed = await canParticipateInChat(eventId, authUser.id);
  if (!allowed) {
    return { success: false as const, error: { code: "FORBIDDEN" } };
  }
  if (await isEventTeamArchived(eventId)) {
    return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
  }

  const [row] = await db
    .insert(eventMessages)
    .values({
      matchSessionId: eventId,
      authorId: authUser.id,
      text: trimmed,
    })
    .returning();

  const t = await getTranslations("callupWorkflow");
  const message: ChatMessage = {
    id: row.id,
    authorId: row.authorId,
    authorName: authUser.name || t("unnamedAthlete"),
    text: row.text,
    createdAt: (row.createdAt ?? new Date()).toISOString(),
    deletedAt: null,
    censoredAt: null,
  };

  await notifyChatChanged(eventId);
  return { success: true as const, data: message };
}

/** Soft-delete: the author can delete their own message. */
export async function deleteMyMessage(messageId: number) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const msg = await db.query.eventMessages.findFirst({
    where: eq(eventMessages.id, messageId),
  });

  if (!msg) {
    return { success: false as const, error: { code: "NOT_FOUND" } };
  }
  if (msg.authorId !== authUser.id) {
    return { success: false as const, error: { code: "FORBIDDEN" } };
  }
  if (await isEventTeamArchived(msg.matchSessionId)) {
    return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
  }

  await db
    .update(eventMessages)
    .set({ deletedAt: new Date() })
    .where(eq(eventMessages.id, messageId));
  await notifyChatChanged(msg.matchSessionId);

  return { success: true as const };
}

/** Captain moderation: blur a participant's message (censorship). */
export async function censorMessage(messageId: number) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const msg = await db.query.eventMessages.findFirst({
    columns: { matchSessionId: true },
    where: eq(eventMessages.id, messageId),
  });
  if (!msg) {
    return { success: false as const, error: { code: "NOT_FOUND" } };
  }

  if (!(await canModerateEventChat(msg.matchSessionId, authUser.id))) {
    return { success: false as const, error: { code: "FORBIDDEN" } };
  }
  if (await isEventTeamArchived(msg.matchSessionId)) {
    return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
  }

  await db
    .update(eventMessages)
    .set({ censoredAt: new Date() })
    .where(eq(eventMessages.id, messageId));
  await notifyChatChanged(msg.matchSessionId);

  return { success: true as const };
}

/** Captain can undo censorship. */
export async function uncensorMessage(messageId: number) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return { success: false as const, error: { code: "UNAUTHORIZED" } };
  }

  const msg = await db.query.eventMessages.findFirst({
    columns: { matchSessionId: true },
    where: eq(eventMessages.id, messageId),
  });
  if (!msg) {
    return { success: false as const, error: { code: "NOT_FOUND" } };
  }

  if (!(await canModerateEventChat(msg.matchSessionId, authUser.id))) {
    return { success: false as const, error: { code: "FORBIDDEN" } };
  }
  if (await isEventTeamArchived(msg.matchSessionId)) {
    return { success: false as const, error: { code: "TEAM_ARCHIVED" } };
  }

  await db
    .update(eventMessages)
    .set({ censoredAt: null })
    .where(eq(eventMessages.id, messageId));
  await notifyChatChanged(msg.matchSessionId);

  return { success: true as const };
}
