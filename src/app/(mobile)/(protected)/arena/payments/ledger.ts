import {
  PAYMENT_OVERVIEW_STATUSES,
  type PaymentOverviewStatus,
} from "@/constants/payments";
import type { Charge } from "@/hooks/use-payments";
export const order: PaymentOverviewStatus[] = [
  "validating",
  "pending",
  "refused",
  "confirmed",
  "refunded",
  "credited",
];
export const isCurrent = (p: Charge) =>
  p.status !== "refunded" && p.status !== "credited";
export function isEditable(p: Charge) {
  return isCurrent(p) && PAYMENT_OVERVIEW_STATUSES.some(s => s === p.status);
}
export function totals(rows: Pick<Charge, "status" | "amountCents">[]) {
  const amounts = { confirmed: 0, validating: 0, pending: 0, refused: 0 };
  for (const p of rows) {
    if (
      p.status === "confirmed" ||
      p.status === "validating" ||
      p.status === "pending" ||
      p.status === "refused"
    )
      amounts[p.status] += p.amountCents;
  }
  const expected = Object.values(amounts).reduce((a, b) => a + b, 0);
  return {
    ...amounts,
    expected,
    percent: expected ? Math.round((amounts.confirmed / expected) * 100) : 0,
  };
}
export interface Filter {
  eventId: number;
  status: PaymentOverviewStatus | "all";
}
export const clearFilter: Filter = { eventId: 0, status: "all" };
function normal(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
}
export function selectCharges(
  rows: Charge[],
  query: string,
  filter: Filter,
  includeClosed = true,
) {
  const q = normal(query);
  return rows.filter(
    p =>
      (includeClosed || filter.status !== "all" || isCurrent(p)) &&
      (!filter.eventId || p.event.id === filter.eventId) &&
      (filter.status === "all" || p.status === filter.status) &&
      (!q ||
        normal([p.player.name, p.event.title, p.id].join(" ")).includes(q)),
  );
}
export function groupCharges<T, Row>(rows: Row[], key: (p: Row) => T) {
  const groups = new Map<T, Row[]>();
  for (const p of rows) {
    const id = key(p);
    const group = groups.get(id);
    if (group) group.push(p);
    else groups.set(id, [p]);
  }
  return [...groups.values()];
}
export function totalLabel(
  rows: Charge[],
  money: (cents: number, code: string) => string,
) {
  return groupCharges(rows, p => p.currency)
    .map(group =>
      money(
        group.reduce((sum, p) => sum + p.amountCents, 0),
        group[0].currency,
      ),
    )
    .join(" · ");
}
export function eventLabel(p: Charge, locale: string) {
  const instant = new Date(p.event.startsAt);
  const year =
    instant.getFullYear() === new Date().getFullYear()
      ? ""
      : ` ${instant.getFullYear()}`;
  const date =
    locale === "pt-PT"
      ? `${instant.getDate()} ${new Intl.DateTimeFormat(locale, { month: "short" }).format(instant).replace(".", "")}`
      : new Intl.DateTimeFormat(locale, {
          day: "numeric",
          month: "short",
        }).format(instant);
  return `${p.event.title} · ${date}${year}`;
}
