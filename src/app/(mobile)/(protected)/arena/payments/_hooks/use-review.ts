"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import {
  requestPaymentProof,
  updatePaymentStatus,
} from "@/actions/payments/payments.actions";
import { useArenaTask } from "@/hooks/use-arena-task";
import type { Charge, usePayments } from "@/hooks/use-payments";
import {
  acquirePaymentActionLock,
  releasePaymentActionLock,
} from "./payment-action-lock";

type Decision = "approved" | "rejected" | "sent";
export type ReviewStep =
  | "check"
  | "confirm"
  | "reject"
  | "request"
  | Decision
  | "changed"
  | "unknown"
  | "retry"
  | "access"
  | "emailUnknown";

export function useReview(row: Charge, query: ReturnType<typeof usePayments>) {
  const first = row.status === "confirmed" ? "reject" : "check";
  const [step, move] = useState<ReviewStep>(first);
  const [pending, setPending] = useState(false);
  const lock = useRef(false);
  const cache = useQueryClient();
  const paymentId = Number(row.id.slice(4));
  const track = useArenaTask("payment_review", paymentId);
  const latest = query.payments.find(p => p.id === row.id);
  const done = step === "approved" || step === "rejected" || step === "sent";
  const currentStep = (): ReviewStep => {
    if (pending || step === "access") return step;
    if (query.error) return "unknown";
    if (!latest || latest.reviewerId !== row.reviewerId) return "access";
    if (step === "emailUnknown" || step === "changed") return step;
    if (done) {
      const expected =
        step === "approved"
          ? "confirmed"
          : step === "rejected"
            ? "refused"
            : row.status;
      if (
        latest.status !== expected ||
        (step === "sent" && latest.proofRequestStatus !== "sent")
      )
        return "changed";
      return step;
    }
    return latest.version === row.version &&
      latest.proofRequestStatus === row.proofRequestStatus
      ? step
      : "changed";
  };

  // After a lost response only re-read. Never replay a mutation or email.
  async function reconcile(acknowledged?: Decision) {
    const fresh = await query.refetch();
    if (fresh.error || !fresh.data) {
      move("unknown");
      return;
    }
    const current = fresh.data.find(p => p.id === row.id);
    if (!current || current.reviewerId !== row.reviewerId) {
      move("access");
      return;
    }
    if (acknowledged) move(acknowledged);
    else if (
      current.proofRequestStatus === "unknown" &&
      row.proofRequestStatus === "sending"
    )
      move("emailUnknown");
    else if (
      current.version === row.version &&
      row.proofRequestStatus === "sending"
    )
      move("check");
    else if (current.version === row.version) move("retry");
    else if (current.proofRequestStatus === "unknown") move("emailUnknown");
    else move("changed");
    for (const key of [
      ["myPayment", row.event.id],
      ["payment", paymentId],
    ]) {
      void cache.invalidateQueries({ queryKey: key }).catch(() => undefined);
    }
  }

  async function run(action: Decision | "refresh") {
    if (!acquirePaymentActionLock(lock)) return;
    setPending(true);
    try {
      if (action === "refresh") {
        await reconcile();
        return;
      }
      track("first_action");
      const input = {
        paymentId,
        version: row.version,
        reviewerId: row.reviewerId,
      };
      const response =
        action === "sent"
          ? await requestPaymentProof({
              ...input,
              confirmResend: !!row.proofRequestStatus,
            })
          : await updatePaymentStatus({
              ...input,
              status: action,
              amountCents: row.amountCents,
              currency: row.currency,
            });
      if (!response.success) {
        track("error");
        if (
          [
            "UNAUTHORIZED",
            "FORBIDDEN",
            "TEAM_ARCHIVED",
            "PAYMENT_NOT_FOUND",
            "VALIDATION_ERROR",
          ].includes(response.error.code)
        ) {
          move("access");
          await query.refetch();
        } else await reconcile();
        return;
      }
      track("completed");
      await reconcile(action);
    } catch {
      track("error");
      await reconcile().catch(() => move("unknown"));
    } finally {
      setPending(false);
      releasePaymentActionLock(lock);
    }
  }
  return { step: currentStep(), move, run, pending, latest, first } as const;
}
