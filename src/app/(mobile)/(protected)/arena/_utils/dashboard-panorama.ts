import { normalizePlayerSector } from "@/app/(mobile)/(protected)/arena/squads/_utils/squad-sectors";
import { PAYMENT_OVERVIEW_STATUS } from "@/constants/payments";
import type { SquadMember } from "@/hooks/use-dashboard";
import type { Charge } from "@/hooks/use-payments";
import { groupCharges, totals } from "../payments/ledger";

export interface SquadPulseMetrics {
  total: number;
  verified: number;
  unverified: number;
  sectors: {
    gk: number;
    def: number;
    mid: number;
    fwd: number;
  };
}

export interface PaymentsPulseMetrics {
  received: string;
  pending: string;
  validating: string;
  awaitingValidationCount: number;
  totalCount: number;
}

export function computeSquadPulse(squad: SquadMember[]): SquadPulseMetrics {
  let verified = 0;
  let unverified = 0;
  const sectors = { gk: 0, def: 0, mid: 0, fwd: 0 };

  for (const player of squad) {
    if (player.isVerified) {
      verified += 1;
    } else {
      unverified += 1;
    }

    const sector = normalizePlayerSector(player.position);
    if (sector === "GK") sectors.gk += 1;
    else if (sector === "DEF") sectors.def += 1;
    else if (sector === "MID") sectors.mid += 1;
    else if (sector === "FWD") sectors.fwd += 1;
  }

  return {
    total: squad.length,
    verified,
    unverified,
    sectors,
  };
}

export function computePaymentsPulse(
  payments: Pick<Charge, "id" | "status" | "amountCents" | "currency">[],
  money: (cents: number, currency: string) => string,
): PaymentsPulseMetrics {
  const unique = [...new Map(payments.map(row => [row.id, row])).values()];
  const groups = groupCharges(unique, row => row.currency).map(rows => ({
    currency: rows[0].currency,
    ...totals(rows),
  }));
  function format(key: "confirmed" | "pending" | "validating") {
    return groups
      .filter(group => key === "confirmed" || group[key] > 0)
      .map(group => money(group[key], group.currency))
      .join(" · ");
  }
  return {
    received: format("confirmed"),
    pending: format("pending"),
    validating: format("validating"),
    awaitingValidationCount: unique.filter(
      row => row.status === PAYMENT_OVERVIEW_STATUS.VALIDATING,
    ).length,
    totalCount: unique.length,
  };
}

export function formatWeekEventDayTime(date: Date, locale: string): string {
  const weekday = date
    .toLocaleDateString(locale, { weekday: "short" })
    .replace(/\.$/, "")
    .toUpperCase();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${weekday} ${hh}:${mm}`;
}

export function formatHeroDateHeader(date: Date, locale: string): string {
  const weekday = date
    .toLocaleDateString(locale, { weekday: "short" })
    .replace(/\.$/, "")
    .toUpperCase();
  const day = date.getDate();
  const month = date
    .toLocaleDateString(locale, { month: "short" })
    .replace(/\.$/, "")
    .toUpperCase();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${weekday} ${day} ${month} · ${hh}:${mm}`;
}
