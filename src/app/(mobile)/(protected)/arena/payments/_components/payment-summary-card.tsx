"use client";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ChevronRight } from "lucide-react";
import type { Charge } from "@/hooks/use-payments";
import { useChargeFormat } from "../_hooks/use-charge-format";
import { totals } from "../ledger";

export function Cover({
  field = false,
  ball = false,
}: {
  field?: boolean;
  ball?: boolean;
}) {
  const { scrollY } = useScroll(),
    reduce = useReducedMotion();
  const y = useTransform(scrollY, [0, 330], [0, 28]);
  return (
    <>
      <motion.div
        aria-hidden
        className={`pay-photo ${field ? "field" : ball ? "ball" : ""}`}
        style={{ y: reduce ? 0 : y }}
      />
      <svg
        className="pay-route"
        aria-hidden="true"
        viewBox="0 0 64 64"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      >
        <path d="M1 1l8 8m-8 0 8-8M48 51l10 4 2-10" />
        <path strokeDasharray="5 5" d="M15 10Q51 26 58 55" />
      </svg>
    </>
  );
}
export function Meter({ value }: { value: number }) {
  return (
    <span className="pay-track" aria-hidden>
      <span style={{ transform: `scaleX(${value / 100})` }} />
    </span>
  );
}
export function Summary({
  rows,
  manage,
  byEvent,
  filter,
}: {
  rows: Charge[];
  manage: boolean;
  byEvent: boolean;
  filter: (status: "validating" | "pending" | "refused") => void;
}) {
  const { t, money } = useChargeFormat(),
    stats = totals(rows);
  const fmt = (n: number) => money(n, rows[0].currency);
  const actions = (["validating", "pending", "refused"] as const).filter(
    status => rows.some(p => p.status === status),
  );
  return (
    <section className="pay-hero" data-field={byEvent}>
      <Cover field={byEvent} />
      <h2>{manage ? t("received") : t("paid")}</h2>
      <div className="pay-amount">
        <strong key={stats.confirmed}>{fmt(stats.confirmed)}</strong>{" "}
        {t("of", { value: fmt(stats.expected) })}
      </div>
      <div className="pay-meter">
        <Meter value={stats.percent} />
        {stats.percent}%
      </div>
      {actions.length > 0 && (
        <div className="pay-values">
          {actions.map(status => (
            <button
              type="button"
              className="press"
              data-state={status}
              key={status}
              onClick={() => filter(status)}
            >
              <span>{t(`group_${status}`)}</span>
              <strong>{fmt(stats[status])}</strong>
              <ChevronRight size={17} aria-hidden />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
