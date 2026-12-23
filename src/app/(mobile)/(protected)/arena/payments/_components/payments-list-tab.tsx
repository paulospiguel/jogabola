"use client";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  FileSearch,
} from "lucide-react";
import { useState } from "react";
import { JbAvatar } from "@/components/arena/avatar";
import type { Charge } from "@/hooks/use-payments";
import { useChargeFormat } from "../_hooks/use-charge-format";
import { groupCharges, isCurrent, order, totalLabel, totals } from "../ledger";
import { Meter } from "./payment-summary-card";

type PickRow = (row: Charge) => void;
interface ListProps {
  rows: Charge[];
  open: PickRow;
  manage: boolean;
  history: boolean;
  byEvent: boolean;
  filtered: boolean;
}
export function PaymentsList({
  rows,
  open,
  manage,
  byEvent,
  history,
  filtered,
}: ListProps) {
  const { t, money } = useChargeFormat();
  const groups = groupCharges(rows, r => r.event.id);
  const count = rows.length;
  if (!manage || history)
    return (
      <section className="pay-section">
        <h2>
          {manage ? t("records") : t("personal")}{" "}
          <small>{t("count", { count })}</small>
        </h2>
        {rows.map((row, i) => (
          <Row key={row.id} {...{ row, open, i }} personal={!manage} />
        ))}
      </section>
    );
  if (byEvent)
    return (
      <section className="pay-section">
        <h2>
          {t("callups")} · {groups.length}
          <small>
            {filtered
              ? totalLabel(rows, money)
              : t("pendingSum", {
                  value: money(totals(rows).pending, rows[0].currency),
                })}
          </small>
        </h2>
        {groups.map((group, i) => (
          <EventCard
            key={group[0].event.id}
            rows={group}
            open={open}
            initial={i === 0}
            filtered={filtered}
          />
        ))}
      </section>
    );
  const sections = groupCharges(rows, r => r.status).sort(
    ([a], [b]) => order.indexOf(a.status) - order.indexOf(b.status),
  );
  return (
    <>
      {sections.map(group => {
        const status = group[0].status;
        return (
          <section className="pay-section" key={status}>
            <h2>
              {order.includes(status) ? t(`group_${status}`) : t("other")} ·{" "}
              {group.length}
              <small>{totalLabel(group, money)}</small>
            </h2>
            {group.map((row, i) => (
              <Row
                key={row.id}
                {...{ row, open, i }}
                review={status === "validating"}
              />
            ))}
          </section>
        );
      })}
    </>
  );
}
function EventCard({
  rows,
  initial,
  open,
  filtered,
}: {
  rows: Charge[];
  initial: boolean;
  open: PickRow;
  filtered: boolean;
}) {
  const { t, money, event } = useChargeFormat(),
    [expanded, setExpanded] = useState(initial),
    [full, setFull] = useState(false);
  const stats = totals(rows),
    active = rows.some(isCurrent);
  const fmt = (n: number) => money(n, rows[0].currency);
  const waiting = rows.filter(p => p.status === "validating");
  const preview = full || filtered ? rows : waiting.slice(0, 1);
  return (
    <article className="pay-card">
      <button
        className="press pay-group"
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
      >
        <span>
          <strong>{event(rows[0])}</strong>
          <b>
            {filtered || !active
              ? t("count", { count: rows.length })
              : fmt(stats.confirmed) +
                " " +
                t("of", { value: fmt(stats.expected) })}
          </b>
          <ChevronDown size={20} />
        </span>
        {active && !filtered && <Meter value={stats.percent} />}
        <span className="pay-breakdown">
          {groupCharges(rows, p => p.status)
            .sort(
              ([a], [b]) => order.indexOf(a.status) - order.indexOf(b.status),
            )
            .map(group => (
              <span key={group[0].status} data-status={group[0].status}>
                {group.length}{" "}
                {order.includes(group[0].status)
                  ? t(
                      group.length === 1
                        ? group[0].status
                        : `group_${group[0].status}`,
                    ).toLocaleLowerCase()
                  : t("other")}
              </span>
            ))}
        </span>
      </button>
      {expanded && (
        <div>
          {preview.map((row, i) => (
            <Row
              key={row.id}
              {...{ row, open, i }}
              compact
              review={row.status === "validating"}
            />
          ))}
          {!filtered && rows.length > preview.length && !full && (
            <button
              type="button"
              className="press pay-link"
              onClick={() => setFull(true)}
            >
              {t("show", { count: rows.length })}
              <ArrowRight size={17} />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
export function StateLabel({ row }: { row: Charge }) {
  const { t } = useChargeFormat();
  return (
    <span data-status={row.status}>
      {order.includes(row.status) ? t(row.status) : t("other")}
    </span>
  );
}
function Row({
  row,
  open,
  i,
  review = false,
  compact = false,
  personal = false,
}: {
  row: Charge;
  open: PickRow;
  i: number;
  review?: boolean;
  compact?: boolean;
  personal?: boolean;
}) {
  const { amount, event, method, t } = useChargeFormat();
  return (
    <button
      type="button"
      data-charge={row.id}
      className={`press pay-row ${personal ? "personal" : ""}`}
      style={{ animationDelay: `${Math.min(i, 8) * 28}ms` }}
      onClick={() => open(row)}
    >
      {!personal && (
        <JbAvatar image={row.player.image} name={row.player.name} size={40} />
      )}
      <span className="pay-id">
        <strong>{personal ? event(row) : row.player.name}</strong>
        <span>
          {personal && <StateLabel row={row} />}
          {personal || compact ? method(row.method) : event(row)}
        </span>
      </span>
      <span className="pay-value">
        <strong>{amount(row)}</strong>
        {!review && !personal && <StateLabel row={row} />}
      </span>
      {review ? (
        <span className="pay-main">
          <span className="sr-only">{t("validating")}</span>
          <FileSearch size={18} />
          {t("review")}
        </span>
      ) : (
        <ChevronRight size={18} />
      )}
    </button>
  );
}
