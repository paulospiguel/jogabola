"use client";

import {
  Banknote,
  Check,
  Clock,
  CreditCard,
  ExternalLink,
  Landmark,
  Smartphone,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Loader } from "@/components/ui/loader";
import { PAYMENT_STATUS } from "@/constants/payments";
import { resolvePaymentIntlLocale } from "@/lib/payment-status";
import type { TeamPaymentConfig } from "@/types/payments";
import type { PaymentMethodStatus } from "./payment-method-shared";
import { CopyButton } from "./payment-method-shared";

function useAmount(amountCents: number, currency: string) {
  return new Intl.NumberFormat(resolvePaymentIntlLocale(useLocale()), {
    style: "currency",
    currency: currency || "EUR",
  }).format(amountCents / 100);
}

function formatIban(iban: string): string {
  const clean = iban.replace(/\s+/g, "").toUpperCase();
  const parts = [];
  for (let i = 0; i < clean.length; i += 4) {
    parts.push(clean.substring(i, i + 4));
  }
  return parts.join(" ");
}

export function StripeMethodCard({
  status,
  amountCents,
  currency,
  busy,
  locked,
  onPay,
}: {
  status: PaymentMethodStatus;
  amountCents: number;
  currency: string;
  onPay: () => void;
  busy: boolean;
  locked: boolean;
}) {
  const t = useTranslations("athleteRsvp.paymentMethodCard");
  const amount = useAmount(amountCents, currency);
  const isPaid = status === PAYMENT_STATUS.PAID;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-arena-meta text-arena-text-muted">
        {t("methods.stripe.info")}
      </p>
      {isPaid ? (
        <div className="flex items-center gap-2 rounded-arena-control border border-arena-success/30 bg-arena-success/10 px-3 py-2.5">
          <Check size={14} className="text-arena-success" strokeWidth={2.5} />
          <span className="text-arena-meta font-semibold text-arena-success">
            {t("methods.stripe.confirmMsg", { amount })}
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={onPay}
          disabled={locked || status === PAYMENT_STATUS.PENDING}
          aria-busy={busy}
          className="press flex min-h-[46px] w-full items-center justify-center gap-2 rounded-arena-control bg-arena-primary text-arena-body font-bold text-arena-on-primary transition-colors hover:bg-arena-primary/95 disabled:opacity-60"
        >
          {busy ? (
            <Loader />
          ) : status === PAYMENT_STATUS.PENDING ? (
            <Clock size={15} />
          ) : (
            <CreditCard size={15} />
          )}
          {t("actions.pay", { amount })}
          {status !== PAYMENT_STATUS.PENDING && (
            <ExternalLink size={13} className="opacity-70" />
          )}
        </button>
      )}
    </div>
  );
}

export function MbwayMethodCard({
  status,
  config,
  amountCents,
  currency,
  busy,
  locked,
  onProofSubmit,
}: {
  status: PaymentMethodStatus;
  config: TeamPaymentConfig["mbway"];
  amountCents: number;
  currency: string;
  onProofSubmit: () => void;
  busy: boolean;
  locked: boolean;
}) {
  const t = useTranslations("athleteRsvp.paymentMethodCard");
  const amount = useAmount(amountCents, currency);

  return (
    <div className="flex flex-col gap-3">
      {config.phone && (
        <div className="rounded-arena-control border border-arena-border bg-arena-bg-sec/60 p-3">
          <p className="mb-1.5 text-arena-label font-bold uppercase tracking-wider text-arena-text-muted">
            {t("methods.mbway.sendTo")}
          </p>
          <div className="flex items-center justify-between gap-2">
            <div>
              {config.name && (
                <p className="text-arena-meta font-semibold text-arena-text">
                  {config.name}
                </p>
              )}
              <p className="font-mono text-arena-section font-bold text-arena-primary">
                {config.phone}
              </p>
            </div>
            <CopyButton value={config.phone} />
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-arena-border pt-2">
            <span className="text-arena-label text-arena-text-muted">
              {t("methods.mbway.amount")}
            </span>
            <span className="text-arena-body font-bold text-arena-text">
              {amount}
            </span>
          </div>
        </div>
      )}

      {status === PAYMENT_STATUS.PAID ? (
        <div className="flex items-center gap-2 rounded-arena-control border border-arena-success/30 bg-arena-success/10 px-3 py-2.5">
          <Check size={14} className="text-arena-success" strokeWidth={2.5} />
          <span className="text-arena-meta font-semibold text-arena-success">
            {t("methods.mbway.proofMsg")}
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={onProofSubmit}
          disabled={locked || status === PAYMENT_STATUS.PENDING}
          aria-busy={busy}
          className="press flex min-h-[46px] w-full items-center justify-center gap-2 rounded-arena-control border border-arena-danger/40 bg-arena-danger/10 text-arena-body font-bold text-arena-danger transition-all hover:bg-arena-danger/15 disabled:opacity-60"
        >
          {busy ? (
            <Loader />
          ) : status === PAYMENT_STATUS.PENDING ? (
            <Clock size={15} />
          ) : (
            <Smartphone size={15} />
          )}
          {t("actions.sent")}
        </button>
      )}

      {status === PAYMENT_STATUS.PENDING && (
        <p className="text-center text-arena-label text-arena-text-muted">
          {t("methods.mbway.waitingMsg")}
        </p>
      )}
    </div>
  );
}

export function CashMethodCard({
  status,
  config,
  amountCents,
  currency,
  busy,
  locked,
  onConfirmIntent,
}: {
  status: PaymentMethodStatus;
  config: TeamPaymentConfig["cash"];
  amountCents: number;
  currency: string;
  onConfirmIntent: () => void;
  busy: boolean;
  locked: boolean;
}) {
  const t = useTranslations("athleteRsvp.paymentMethodCard");
  const amount = useAmount(amountCents, currency);

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-arena-control border border-arena-border bg-arena-bg-sec/60 px-3 py-3">
        <p className="text-arena-meta text-arena-text-sec">
          {config.instructions ?? t("methods.cash.defaultInstructions")}
        </p>
        <p className="mt-2 text-arena-label text-arena-text-muted">
          {t("methods.cash.amount")}:{" "}
          <strong className="text-arena-text">{amount}</strong>
        </p>
      </div>

      {status === PAYMENT_STATUS.PAID ? (
        <div className="flex items-center gap-2 rounded-arena-control border border-arena-success/30 bg-arena-success/10 px-3 py-2.5">
          <Check size={14} className="text-arena-success" strokeWidth={2.5} />
          <span className="text-arena-meta font-semibold text-arena-success">
            {t("methods.cash.paidMsg")}
          </span>
        </div>
      ) : status === PAYMENT_STATUS.PENDING ? (
        <div className="flex items-center gap-2 rounded-arena-control border border-arena-info/30 bg-arena-info/10 px-3 py-2.5">
          <Clock size={14} className="text-arena-info" />
          <span className="text-arena-meta font-semibold text-arena-info">
            {t("methods.mbway.waitingMsg")}
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={onConfirmIntent}
          disabled={locked}
          aria-busy={busy}
          className="press flex min-h-[46px] w-full items-center justify-center gap-2 rounded-arena-control border border-arena-success/40 bg-arena-success/10 text-arena-body font-bold text-arena-success transition-all hover:bg-arena-success/15"
        >
          {busy ? <Loader /> : <Banknote size={15} />}
          {t("actions.willPayCash")}
        </button>
      )}
    </div>
  );
}

export function TransferMethodCard({
  status,
  config,
  amountCents,
  currency,
  busy,
  locked,
  onProofSubmit,
}: {
  status: PaymentMethodStatus;
  config: TeamPaymentConfig["transfer"];
  amountCents: number;
  currency: string;
  onProofSubmit: () => void;
  busy: boolean;
  locked: boolean;
}) {
  const t = useTranslations("athleteRsvp.paymentMethodCard");
  const amount = useAmount(amountCents, currency);
  const formattedIban = config.iban ? formatIban(config.iban) : "";

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-arena-control border border-arena-border bg-arena-bg-sec/60 p-3">
        {config.name && (
          <div className="mb-3">
            <p className="mb-1 text-arena-label font-bold uppercase tracking-wider text-arena-text-muted">
              {t("methods.transfer.holder")}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-arena-meta font-semibold text-arena-text">
                {config.name}
              </span>
              <CopyButton value={config.name} />
            </div>
          </div>
        )}

        {config.iban && (
          <div>
            <p className="mb-1 text-arena-label font-bold uppercase tracking-wider text-arena-text-muted">
              {t("methods.transfer.iban")}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-arena-body font-bold text-arena-primary break-all">
                {formattedIban}
              </span>
              <CopyButton value={config.iban} />
            </div>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-arena-border pt-2">
          <span className="text-arena-label text-arena-text-muted">
            {t("methods.mbway.amount")}
          </span>
          <span className="text-arena-body font-bold text-arena-text">
            {amount}
          </span>
        </div>
      </div>

      {status === PAYMENT_STATUS.PAID ? (
        <div className="flex items-center gap-2 rounded-arena-control border border-arena-success/30 bg-arena-success/10 px-3 py-2.5">
          <Check size={14} className="text-arena-success" strokeWidth={2.5} />
          <span className="text-arena-meta font-semibold text-arena-success">
            {t("methods.transfer.proofMsg")}
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={onProofSubmit}
          disabled={locked || status === PAYMENT_STATUS.PENDING}
          aria-busy={busy}
          className="press flex min-h-[46px] w-full items-center justify-center gap-2 rounded-arena-control border border-arena-primary/40 bg-arena-primary/10 text-arena-body font-bold text-arena-primary transition-all hover:bg-arena-primary/15 disabled:opacity-60"
        >
          {busy ? (
            <Loader />
          ) : status === PAYMENT_STATUS.PENDING ? (
            <Clock size={15} />
          ) : (
            <Landmark size={15} />
          )}
          {t("actions.sent")}
        </button>
      )}

      {status === PAYMENT_STATUS.PENDING && (
        <p className="text-center text-arena-label text-arena-text-muted">
          {t("methods.transfer.waitingMsg")}
        </p>
      )}
    </div>
  );
}
