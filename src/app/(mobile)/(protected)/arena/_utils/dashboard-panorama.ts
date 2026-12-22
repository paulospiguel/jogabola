import { normalizePlayerSector } from "@/app/(mobile)/(protected)/arena/squads/_utils/squad-sectors";
import { PAYMENT_OVERVIEW_STATUS } from "@/constants/payments";
import type { SquadMember } from "@/hooks/use-dashboard";
import type { Payment } from "@/hooks/use-payments";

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
  receivedAmount: number;
  pendingAmount: number;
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

export function parsePaymentAmount(raw: string): number {
  const normalized = raw.replace(/[^\d.,-]/g, "").replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function computePaymentsPulse(
  payments: Payment[],
): PaymentsPulseMetrics {
  let receivedAmount = 0;
  let pendingAmount = 0;
  let awaitingValidationCount = 0;

  // A new proof can produce another joined row for the same payment.
  const seen = new Set<string>();
  for (const payment of payments) {
    if (seen.has(payment.id)) continue;
    seen.add(payment.id);
    const amount = parsePaymentAmount(payment.amount);
    if (payment.status === PAYMENT_OVERVIEW_STATUS.CONFIRMED) {
      receivedAmount += amount;
    } else if (payment.status === PAYMENT_OVERVIEW_STATUS.VALIDATING) {
      pendingAmount += amount;
      awaitingValidationCount += 1;
    } else if (payment.status === PAYMENT_OVERVIEW_STATUS.PENDING) {
      pendingAmount += amount;
    }
  }

  return {
    receivedAmount: Math.round(receivedAmount * 100) / 100,
    pendingAmount: Math.round(pendingAmount * 100) / 100,
    awaitingValidationCount,
    totalCount: seen.size,
  };
}

export function formatCurrencyCompact(amount: number, locale: string): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  const resolvedLocale =
    locale === "pt"
      ? "pt-PT"
      : locale === "es"
        ? "es-ES"
        : locale === "fr"
          ? "fr-FR"
          : locale;
  return new Intl.NumberFormat(resolvedLocale, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(amount);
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
