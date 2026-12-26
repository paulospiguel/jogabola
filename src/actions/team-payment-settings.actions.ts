"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { upsertTeamPaymentSettingsForUser } from "@/db/queries/match-sessions";
import { lockTeamForWrite } from "@/db/queries/team-authz";
import { teamPaymentSettings } from "@/db/schema";
import { withAction, withAuthAction } from "@/lib/action-helpers";
import {
  type MaskedPayoutSettings,
  maskPayoutSettings,
} from "@/lib/payout-reconfigure";
import {
  can,
  canViewTeam,
  isTeamArchived,
  isTeamOwner,
} from "@/lib/team-authz";
import { upsertTeamPaymentSettingsSchema } from "@/schemas/payments.schema";
import type { TeamPaymentConfig } from "@/types/payments";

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
      data: manage ? masked : toPublicPaymentSettings(masked),
    };
  },
);

export const getPublicTeamPaymentSettings = withAction(
  z.object({ teamId: z.number() }),
  async ({ teamId }) => {
    const settings = await db.query.teamPaymentSettings.findFirst({
      where: eq(teamPaymentSettings.teamId, teamId),
    });
    return {
      success: true as const,
      data: toPublicPaymentSettings(maskPayoutSettings(settings)),
    };
  },
);

/**
 * Public (guest-facing) view of the payment settings: only the fields an
 * athlete needs to pay, and only for enabled methods. Internal ids and
 * timestamps never leave the server, and details of disabled methods are
 * not exposed. Runs on top of `maskPayoutSettings`, so a team that still
 * has to reconfigure its payouts after a transfer exposes nothing (ADR 0006).
 */
function toPublicPaymentSettings(
  settings: MaskedPayoutSettings<PaymentSettingsRow> | null,
) {
  if (!settings) return null;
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

// eslint-disable-next-line server-auth-actions
// eslint-disable-next-line react-doctor/server-auth-actions
export async function resolveTeamPaymentConfig(
  teamId: number,
): Promise<TeamPaymentConfig> {
  const settings = toPublicPaymentSettings(
    maskPayoutSettings(
      await db.query.teamPaymentSettings.findFirst({
        where: eq(teamPaymentSettings.teamId, teamId),
      }),
    ),
  );

  return {
    stripe: {
      enabled: settings?.stripeEnabled ?? false,
      accountId: settings?.stripeAccountId ?? undefined,
    },
    mbway: {
      enabled: settings?.mbwayEnabled ?? false,
      phone: settings?.mbwayPhone ?? undefined,
      name: settings?.mbwayName ?? undefined,
    },
    cash: {
      enabled: settings?.cashEnabled ?? true,
      instructions:
        settings?.cashInstructions ?? "Paga ao capitão no início do jogo.",
    },
    transfer: {
      enabled: settings?.transferEnabled ?? false,
      iban: settings?.transferIban ?? undefined,
      name: settings?.transferName ?? undefined,
    },
  };
}
