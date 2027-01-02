"use client";
import { CircleAlert, ShieldCheck } from "lucide-react";
import { useEffect, useRef } from "react";
import { BottomSheet } from "@/components/arena/bottom-sheet";
import { GoalNet } from "@/components/arena/motion/goal-net";
import { LoadingStatus } from "@/components/ui/page-loader";
import type { Charge, usePayments } from "@/hooks/use-payments";
import { useChargeFormat } from "../_hooks/use-charge-format";
import { useReview } from "../_hooks/use-review";
import { totals } from "../ledger";
import { Identity } from "./payment-detail";
import { ReviewSteps } from "./review-steps";

interface ReviewProps {
  row: Charge;
  teamName: string;
  query: ReturnType<typeof usePayments>;
  scope: Charge[];
  close: () => void;
  next: (row: Charge) => void;
}

export function ReviewSheet({
  row,
  teamName,
  query,
  scope,
  close,
  next,
}: ReviewProps) {
  const { t, p, c, money } = useChargeFormat();
  const review = useReview(row, query);
  const { pending, step, latest, run, move, first } = review;
  const content = useRef<HTMLDivElement>(null);
  const complete =
    step === "approved" || step === "rejected" || step === "sent";
  const issue =
    step === "unknown" ||
    step === "retry" ||
    step === "changed" ||
    step === "access" ||
    step === "emailUnknown";
  const queue = scope.filter(
    item =>
      item.status === "validating" &&
      item.id !== row.id &&
      item.currency === row.currency,
  );
  const received = totals(
    query.payments.filter(p => p.currency === row.currency),
  ).confirmed;
  const recipientChanged =
    latest &&
    (latest.destination?.name !== row.destination?.name ||
      latest.destination?.suffix !== row.destination?.suffix);
  const title = () => {
    if (pending) return c("updating");
    if (issue) return t(step === "changed" ? "changed" : "checkStatus");
    if (complete) return t(step);
    if (step === "reject")
      return t(row.status === "confirmed" ? "edit" : "rejectTitle");
    if (step === "request") return t("request");
    if (step === "confirm") return t("checkReceipt");
    if (row.method === "cash") return t("cashTitle");
    return t(row.proofUrl ? "reviewProof" : "reviewTitle");
  };
  useEffect(() => {
    if (step && content.current) {
      content.current.scrollTop = 0;
      if (!pending) content.current.focus({ preventScroll: true });
    }
  }, [step, pending]);
  const display = !pending && (complete || issue) && latest ? latest : row;
  return (
    <BottomSheet
      title={title()}
      noPad
      onClose={() => {
        if (!pending) close();
      }}
      hideClose={pending}
    >
      <div
        className="pay-sheet pay-review"
        aria-busy={pending}
        ref={content}
        tabIndex={-1}
      >
        {step !== "access" && step !== "unknown" && (
          <>
            <div className="pay-reference">
              <span>{teamName}</span>
              <span>{row.id}</span>
            </div>
            <Identity row={display} />
          </>
        )}
        {pending ? (
          <LoadingStatus className="pay-note" label={c("updating")} />
        ) : issue ? (
          <>
            <p role="alert" className="pay-note warn">
              <CircleAlert aria-hidden />
              {t(
                step === "changed"
                  ? recipientChanged
                    ? "recipientChanged"
                    : "currentState"
                  : step === "retry"
                    ? "unchanged"
                    : step,
              )}
            </p>
            {step === "changed" && latest?.proofRequestStatus && (
              <p className="pay-note">
                {t(
                  latest.proofRequestStatus === "sent"
                    ? "previousEmail"
                    : latest.proofRequestStatus === "sending"
                      ? "sendingProof"
                      : "emailUnknown",
                )}
              </p>
            )}
            {step === "unknown" && (
              <button
                className="press pay-main"
                type="button"
                onClick={() => void run("refresh")}
              >
                {t("refresh")}
              </button>
            )}
            {step === "retry" && (
              <button
                className="press pay-main"
                type="button"
                onClick={() => move(first)}
              >
                {t("reviewTitle")}
              </button>
            )}
            {step === "access" && (
              <button
                className="press pay-main"
                type="button"
                onClick={() => window.location.reload()}
              >
                {t("refresh")}
              </button>
            )}
            <button className="press pay-link" type="button" onClick={close}>
              {c("close")}
            </button>
          </>
        ) : complete ? (
          <>
            {step === "approved" && <GoalNet />}
            <output className="pay-note">
              <ShieldCheck aria-hidden />
              {step === "sent"
                ? p("detail.requestProofSuccess")
                : t("after", {
                    value: money(received, row.currency),
                    count: queue.length,
                  })}
            </output>
            {step !== "sent" && queue[0] && (
              <button
                type="button"
                className="press pay-main"
                onClick={() => next(queue[0])}
              >
                {t("next")}
              </button>
            )}
            <button type="button" className="press pay-link" onClick={close}>
              {c("close")}
            </button>
          </>
        ) : (
          <ReviewSteps row={row} review={review} close={close} />
        )}
      </div>
    </BottomSheet>
  );
}
