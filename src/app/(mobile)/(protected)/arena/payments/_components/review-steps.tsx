"use client";
import {
  ArrowRight,
  Check,
  FileQuestion,
  Info,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import type { Charge } from "@/hooks/use-payments";
import { useChargeFormat } from "../_hooks/use-charge-format";
import type { useReview } from "../_hooks/use-review";
import { Proof } from "./payment-detail";

interface StepProps {
  row: Charge;
  review: ReturnType<typeof useReview>;
  close: () => void;
}

export function ReviewSteps({ row, review, close }: StepProps) {
  const { t, p, c, amount } = useChargeFormat();
  const [verified, setVerified] = useState(false);
  const [broken, setBroken] = useState(!!row.unavailableProof);
  const { step, move, run } = review;
  const paid = row.status === "confirmed",
    refused = row.status === "refused";
  const cash = row.method === "cash",
    digital = row.method === "transfer" || row.method === "mbway";
  const proof = !!row.proofUrl && !broken;
  const destination = row.destination;
  const manual = digital && (!proof || !destination?.name);
  const sending = row.proofRequestStatus === "sending";
  const requestAgain = !!row.proofRequestStatus || !!row.proofUrl || broken;
  function back() {
    setVerified(false);
    if (paid) close();
    else move("check");
  }

  if (step === "request" || step === "reject") {
    const request = step === "request";
    return (
      <>
        <p className="pay-note warn">
          <Info aria-hidden />
          {request
            ? t("email", { name: row.player.name })
            : t(paid ? "reverse" : "rejectInfo", { value: amount(row) })}
        </p>
        {request && row.proofRequestStatus && (
          <p className="pay-note">
            {t(
              row.proofRequestStatus === "sent"
                ? "previousEmail"
                : "emailUnknown",
            )}
          </p>
        )}
        {request && row.proofRequestStatus && (
          <label className="press pay-verified">
            <input
              type="checkbox"
              checked={verified}
              onChange={e => setVerified(e.target.checked)}
            />
            {t("confirmedResend")}
          </label>
        )}
        <button
          disabled={request && !!row.proofRequestStatus && !verified}
          className={request ? "press pay-main" : "press pay-main danger"}
          type="button"
          onClick={() => void run(request ? "sent" : "rejected")}
        >
          {request ? t("send") : t("rejectAction")}
        </button>
        <button type="button" className="press pay-link" onClick={back}>
          {c("cancel")}
        </button>
      </>
    );
  }
  const canRequest = digital && !refused && !paid && !sending;
  const requestButton = canRequest && (
    <button
      type="button"
      className={`press ${!proof ? "pay-main" : "pay-link"}`}
      onClick={() => move("request")}
    >
      <FileQuestion size={18} aria-hidden />
      {requestAgain ? p("detail.requestProofAgain") : t("request")}
    </button>
  );

  return (
    <>
      {digital &&
        (destination ? (
          <div className="pay-destination">
            <span>{t("destination")}</span>
            <strong>
              {destination.name ?? t("unnamed")} · ••• {destination.suffix}
            </strong>
            <small>{t("destinationInfo")}</small>
          </div>
        ) : (
          <p className="pay-note warn">
            <Info aria-hidden />
            {t("missingData")}
          </p>
        ))}
      {step === "confirm" ? (
        <>
          <p className="pay-note">
            <ShieldCheck aria-hidden />
            {t("effect", { value: amount(row) })}
          </p>
          <label className="press pay-verified">
            <input
              type="checkbox"
              checked={verified}
              onChange={e => setVerified(e.target.checked)}
            />
            {t(
              cash ? "checkedCash" : manual ? "checkedManual" : "checkedBank",
              { value: amount(row), name: row.player.name },
            )}
          </label>
          <button
            type="button"
            className="press pay-main"
            disabled={!verified}
            onClick={() => {
              if (verified) void run("approved");
            }}
          >
            <Check size={19} aria-hidden />
            {t("record", { value: amount(row) })}
          </button>
          <button type="button" className="press pay-link" onClick={back}>
            {c("back")}
          </button>
        </>
      ) : (
        <>
          <Proof row={row} preview onFailure={() => setBroken(true)} />
          {sending && (
            <>
              <output className="pay-note">{t("sendingProof")}</output>
              <button
                type="button"
                className="press pay-link"
                onClick={() => void run("refresh")}
              >
                {t("refresh")}
              </button>
            </>
          )}
          {row.proofRequestStatus === "sent" && (
            <p className="pay-note">{t("previousEmail")}</p>
          )}
          {row.proofRequestStatus === "unknown" && (
            <p className="pay-note warn">{t("emailUnknown")}</p>
          )}
          {!broken && (
            <p className={manual ? "pay-note warn" : "pay-note"}>
              <ShieldCheck aria-hidden />
              {cash
                ? t("cashInfo", { name: row.player.name, value: amount(row) })
                : proof || !canRequest
                  ? t("verify")
                  : t(
                      row.method === "transfer" && !row.transferRequiresProof
                        ? "optional"
                        : "missing",
                    )}
            </p>
          )}
          {refused && <p className="pay-note warn">{t("noRefund")}</p>}
          {!proof && requestButton}
          <div className="pay-actions">
            {!refused && (
              <button
                type="button"
                className="press pay-reject"
                onClick={() => move("reject")}
              >
                {c("decline")}
              </button>
            )}
            <button
              type="button"
              className={`press ${canRequest && !proof ? "pay-secondary" : "pay-main"}`}
              onClick={() => move("confirm")}
            >
              {manual ? p("detail.verify") : t("checkReceipt")}{" "}
              <ArrowRight size={17} aria-hidden />
            </button>
          </div>
          {proof && requestButton}
        </>
      )}
    </>
  );
}
