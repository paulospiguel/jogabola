"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import {
  correctMatchReport,
  matchReportBalance,
  matchReportCandidates,
  readMatchReport,
  recordMatchReport,
} from "@/db/queries/match-reports";
import { matchSessions } from "@/db/schema";
import { withAuthAction } from "@/lib/action-helpers";
import { hasEventEnded } from "@/lib/event-time";
import { resolveEventType } from "@/lib/event-type";
import {
  accessCan,
  accessCanView,
  getTeamAccess,
  isTeamArchived,
} from "@/lib/team-authz";

const eventInput = z.object({ eventId: z.number().int().positive() });
const goals = z.number().int().min(0).max(999);
const closeMatchSchema = eventInput.extend({
  score: z.object({ goalsFor: goals, goalsAgainst: goals }).nullable(),
  participants: z
    .array(
      z.object({
        key: z.string().min(1).max(250),
        status: z.enum(["present", "absent", "unknown"]),
        goals,
      }),
    )
    .max(1000),
  /** Present when correcting a report that is already closed. */
  version: z.date().optional(),
});

export const getMatchReport = withAuthAction(
  eventInput,
  async (actor, { eventId }) => {
    const event = await db.query.matchSessions.findFirst({
      where: eq(matchSessions.id, eventId),
    });
    if (!event) return { success: false, error: { code: "EVENT_NOT_FOUND" } };
    const access = await getTeamAccess(actor.id, event.teamId);
    if (!accessCanView(access))
      return { success: false, error: { code: "FORBIDDEN" } };

    const report = await readMatchReport(db, eventId);
    const mayWrite =
      accessCan(access, "match.manage") &&
      !(await isTeamArchived(event.teamId));
    const mayClose =
      !report &&
      mayWrite &&
      event.status !== "completed" &&
      event.status !== "cancelled" &&
      event.status !== "canceled" &&
      hasEventEnded(event);
    if (!report && !mayClose)
      return { success: false, error: { code: "REPORT_UNAVAILABLE" } };
    const [players, balance] = await Promise.all([
      mayClose ? matchReportCandidates(db, event.id, event.teamId) : [],
      accessCan(access, "payments.manage") && (event.priceCents ?? 0) > 0
        ? matchReportBalance(db, eventId)
        : null,
    ]);

    return {
      success: true,
      data: {
        eventType: resolveEventType(event.title, event.eventType),
        currency: event.currency,
        report,
        canCorrect: Boolean(report) && mayWrite,
        balance,
        players: players.map(({ key, name, confirmed }) => ({
          key,
          name,
          confirmed,
        })),
      },
    };
  },
);

export const closeMatchReport = withAuthAction(
  closeMatchSchema,
  async (actor, { version, ...input }) => {
    const { eventId } = input;
    const report = { actorId: actor.id, ...input };
    const result = version
      ? await correctMatchReport(db, { ...report, version })
      : await recordMatchReport(db, report);
    if (result.success) {
      revalidatePath("/arena");
      revalidatePath("/arena/events");
      revalidatePath(`/arena/events/${eventId}`);
      revalidatePath(`/event/${result.data.shareToken}`);
    }
    return result;
  },
);
