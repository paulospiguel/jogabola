"use client";
import { ArrowUpRight, FileText, Info } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { JbAvatar } from "@/components/arena/avatar";
import type { Charge } from "@/hooks/use-payments";
import { formatArenaDate } from "@/lib/arena-date";
import { useChargeFormat } from "../_hooks/use-charge-format";
import { isEditable } from "../ledger";
import { Cover } from "./payment-summary-card";
import { StateLabel } from "./payments-list-tab";

export function Identity({
  row,
  teamName,
}: {
  row: Charge;
  teamName?: string;
}) {
  const { amount, event, method } = useChargeFormat();
  return (
    <div className="pay-person">
      <JbAvatar name={row.player.name} image={row.player.image} size={46} />
      <div className="pay-id">
        <strong>{row.player.name}</strong>
        <span>
          {event(row)} ·{" "}
          {teamName ?? (
            <span className="pay-method-name">{method(row.method)}</span>
          )}
        </span>
      </div>
      {!teamName && (
        <div className="pay-value">
          <strong>{amount(row)}</strong>
          <StateLabel row={row} />
        </div>
      )}
    </div>
  );
}
export function Proof({
  row,
  preview = false,
  onFailure,
}: {
  row: Charge;
  preview?: boolean;
  onFailure?: () => void;
}) {
  const { p } = useChargeFormat(),
    [failed, setFailed] = useState(false);
  const url = row.proofUrl;
  if (row.unavailableProof)
    return (
      <p className="pay-note warn" role="alert">
        {p("detail.brokenProof")}
      </p>
    );
  if (!url) return null;
  if (!/^\/api\/payment-proofs\/\d+\?file=proof\./.test(url) || failed)
    return (
      <p className="pay-note" role="alert">
        {p("detail.brokenProof")}
      </p>
    );
  return (
    <a className="pay-proof press" target="_blank" rel="noreferrer" href={url}>
      {preview && /\.(jpe?g|png|webp)(\?|$)/i.test(url) && (
        <Image
          unoptimized
          width={420}
          height={220}
          src={url}
          alt={p("detail.proofAlt")}
          referrerPolicy="no-referrer"
          onError={() => {
            setFailed(true);
            onFailure?.();
          }}
        />
      )}
      <span>
        <FileText size={18} />
        {p("detail.viewProof")}
        <ArrowUpRight size={18} />
      </span>
    </a>
  );
}
export function PaymentDetail({
  row,
  manage,
  review,
  archived,
  teamName,
}: {
  row: Charge;
  manage: boolean;
  review: () => void;
  archived: boolean;
  teamName: string;
}) {
  const { t, p, amount, locale, method } = useChargeFormat();
  const decided = row.status === "confirmed" || row.status === "refused";
  return (
    <div className="pay-detail">
      <section className="pay-hero">
        <Cover />
        <h2>
          <StateLabel row={row} />
        </h2>
        <div className="pay-amount">
          <strong>{amount(row)}</strong>
        </div>
      </section>
      <div className="pay-sheet">
        <Identity row={row} teamName={teamName} />
        <p className="pay-pair">
          {p("table.method")}
          <strong>{method(row.method)}</strong>
        </p>
        <p className="pay-pair">
          {t("created")}
          <strong>
            {row.date
              ? formatArenaDate(row.date, locale, {
                  showTime: false,
                  showYear: true,
                })
              : "—"}
          </strong>
        </p>
        <Proof key={row.version} row={row} />
        {!archived && row.canSubmitProof && (
          <Link
            className="press pay-secondary"
            href={`/event/${row.event.id}/payment/result/${row.id.slice(4)}`}
          >
            {t(row.proofUrl ? "replaceProof" : "addProof")}
          </Link>
        )}
        {manage && row.reviewerId && isEditable(row) && (
          <>
            {decided && (
              <p className="pay-note">
                <Info />
                {t("noRefund")}
              </p>
            )}
            <button
              type="button"
              className={decided ? "press pay-secondary" : "press pay-main"}
              onClick={review}
            >
              {decided ? t("edit") : t("review")}
            </button>
          </>
        )}
        {!archived && (
          <Link className="press pay-link" href={`/event/${row.event.id}`}>
            {t("visit")}
          </Link>
        )}
      </div>
    </div>
  );
}
