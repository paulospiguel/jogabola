"use client";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { ScoreText } from "@/components/arena/motion/score-text";
import type { Charge } from "@/hooks/use-payments";
import { useChargeFormat } from "../_hooks/use-charge-format";
import { totals } from "../ledger";

/** Plays only when the received total really rises while on screen. */
function FaceLight({ received }: { received: number }) {
  const [last, setLast] = useState({ received, rises: 0 });
  if (last.received !== received)
    setLast({
      received,
      rises: last.rises + (received > last.received ? 1 : 0),
    });
  return last.rises ? <i key={last.rises} className="pay-light" /> : null;
}

export function Cover({
  field = false,
  ball = false,
  received,
}: {
  field?: boolean;
  ball?: boolean;
  received?: number;
}) {
  const { scrollY } = useScroll(),
    reduce = useReducedMotion();
  const y = useTransform(scrollY, [0, 330], [0, 28]);
  return (
    <motion.div
      aria-hidden
      className={`pay-photo ${field ? "field" : ball ? "ball" : ""}`}
      style={{ y: reduce ? 0 : y }}
    >
      {!field && received !== undefined && <FaceLight received={received} />}
    </motion.div>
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
      <Cover field={byEvent} received={stats.confirmed} />
      <h2>{manage ? t("received") : t("paid")}</h2>
      <div className="pay-amount">
        <strong>
          <ScoreText>{fmt(stats.confirmed)}</ScoreText>
        </strong>{" "}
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
