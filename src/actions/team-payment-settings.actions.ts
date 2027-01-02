"use server";

import { and, eq, gt, isNull, notInArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { upsertTeamPaymentSettingsForUser } from "@/db/queries/match-sessions";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import {
  attendance,
  matchReservations,
  matchSessions,
  teamPaymentSettings,
  teams,
} from "@/db/schema";
import { withAction, withAuthAction } from "@/lib/action-helpers";
import {
  type MaskedPayoutSettings,
  maskPayoutSettings,
} from "@/lib/payout-reconfigure";
import { canActOnReservation } from "@/lib/reservation-access";
import {
  can,
  canViewTeam,
  isTeamArchived,
  isTeamOwner,
} from "@/lib/team-authz";
import { upsertTeamPaymentSettingsSchema } from "@/schemas/payments.schema";

type PaymentSettingsRow = typeof teamPaymentSettings.$inferSelect;

export const upsertTeamPaymentSettings = withAuthAction(
  upsertTeamPaymentSettingsSchema,
  async (user, data) =>
    db.transaction(async tx => {
      await lockTeamForWrite(tx, data.teamId);
      return upsertTeamPaymentSettingsForUser(tx, user.id, data, {
        can: (actor, team, permission) => can(actor, team, permission, tx),
        isTeamOwner: (actor, team) => isTeamOwner(actor, team, tx),
        isTeamArchived: team => isTeamArchived(team, tx),
      });
    }),
);

export const getTeamPaymentSettings = withAuthAction(
  z.object({ teamId: z.number() }),
  async (user, { teamId }) => {
    const canAccessTeam = await canViewTeam(user.id, teamId);
    if (!canAccessTeam) {
      return { success: false, error: { code: "TEAM_NOT_FOUND" } };
    }

    const settings = await db.query.teamPaymentSettings.findFirst({
      where: eq(teamPaymentSettings.teamId, teamId),
    });
    const masked = maskPayoutSettings(settings);
    const manage = await can(user.id, teamId, "payments.manage");
    return {
      success: true as const,
      data: manage ? masked : toMethodAvailability(masked),
    };
  },
);

export const getEventPaymentSettings = withAction(
  z.object({ reservationId: z.number().int().positive() }),
  async ({ reservationId }) => {
    if (!(await canActOnReservation(reservationId))) {
      return { success: false, error: { code: "FORBIDDEN" } };
    }
    const [event] = await db
      .select({ teamId: matchSessions.teamId })
      .from(matchReservations)
      .innerJoin(
        matchSessions,
        eq(matchSessions.id, matchReservations.matchSessionId),
      )
      .innerJoin(teams, eq(teams.id, matchSessions.teamId))
      .innerJoin(
        attendance,
        and(
          eq(attendance.matchSessionId, matchSessions.id),
          eq(attendance.playerId, matchReservations.playerId),
          eq(attendance.status, "confirmed"),
        ),
      )
      .where(
        and(
          eq(matchReservations.id, reservationId),
          gt(matchSessions.priceCents, 0),
          notInArray(matchSessions.status, ["cancelled", "canceled"]),
          isNull(teams.archivedAt),
        ),
      )
      .limit(1);
    if (!event) return { success: false, error: { code: "FORBIDDEN" } };

    const settings = await db.query.teamPaymentSettings.findFirst({
      where: eq(teamPaymentSettings.teamId, event.teamId),
    });
    const masked = maskPayoutSettings(settings);
    return {
      success: true as const,
      data: masked ? toPayerSettings(masked) : null,
    };
  },
);

/**
 * Payer view of the payment settings: only the fields an
 * athlete needs to pay, and only for enabled methods. Internal ids and
 * timestamps never leave the server, and details of disabled methods are
 * not exposed. Runs on top of `maskPayoutSettings`, so a team that still
 * has to reconfigure its payouts after a transfer exposes nothing (ADR 0006).
 */
function toPayerSettings(settings: MaskedPayoutSettings<PaymentSettingsRow>) {
  return {
    payoutReconfigureRequired: settings.payoutReconfigureRequired,
    stripeEnabled: settings.stripeEnabled,
    stripeAccountId: settings.stripeEnabled ? settings.stripeAccountId : null,
    mbwayEnabled: settings.mbwayEnabled,
    mbwayPhone: settings.mbwayEnabled ? settings.mbwayPhone : null,
    mbwayName: settings.mbwayEnabled ? settings.mbwayName : null,
    cashEnabled: settings.cashEnabled,
    cashInstructions: settings.cashEnabled ? settings.cashInstructions : null,
    transferEnabled: settings.transferEnabled,
    transferIban: settings.transferEnabled ? settings.transferIban : null,
    transferName: settings.transferEnabled ? settings.transferName : null,
  };
}

function toMethodAvailability(
  settings: MaskedPayoutSettings<PaymentSettingsRow> | null,
) {
  if (!settings) return null;
  return {
    ...toPayerSettings(settings),
    stripeAccountId: null,
    mbwayPhone: null,
    mbwayName: null,
    transferIban: null,
    transferName: null,
    cashInstructions: null,
  };
}
