"use client";

import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { PaymentMethod, TeamPaymentConfig } from "@/types/payments";
import {
  CashMethodCard,
  MbwayMethodCard,
  StripeMethodCard,
  TransferMethodCard,
} from "./payment-method-cards";
import type { MethodState, PaymentMethodStatus } from "./payment-method-shared";
import { StatusPill, useMethodMeta } from "./payment-method-shared";

export type { PaymentMethodStatus };

interface PaymentMethodCardProps {
  config: TeamPaymentConfig;
  amountCents: number;
  currency?: string;
  initialStatus?: Partial<MethodState>;
  /** Resolves true when the payment was created and the page is moving on. */
  onStripeCheckout?: () => Promise<boolean>;
  onMbwayProof?: () => Promise<boolean>;
  onCashIntent?: () => Promise<boolean>;
  onTransferProof?: () => Promise<boolean>;
}

export function PaymentMethodCard({
  config,
  amountCents,
  currency = "EUR",
  initialStatus,
  onStripeCheckout,
  onMbwayProof,
  onCashIntent,
  onTransferProof,
}: PaymentMethodCardProps) {
  const t = useTranslations("athleteRsvp.paymentMethodCard");
  const methodMeta = useMethodMeta();

  const enabledMethods: PaymentMethod[] = (
    ["stripe", "mbway", "transfer", "cash"] as PaymentMethod[]
  ).filter(m => config[m]?.enabled);

  const [expanded, setExpanded] = useState<PaymentMethod | null>(
    enabledMethods[0] ?? null,
  );

  const status: MethodState = {
    stripe: initialStatus?.stripe ?? "idle",
    mbway: initialStatus?.mbway ?? "idle",
    cash: initialStatus?.cash ?? "idle",
    transfer: initialStatus?.transfer ?? "idle",
  };

  const [submitting, setSubmitting] = useState<PaymentMethod | null>(null);

  async function submit(
    method: PaymentMethod,
    action?: () => Promise<boolean>,
  ) {
    if (!action) return;
    setSubmitting(method);
    // On success the caller navigates away, so the loader stays until unmount.
    const created = await action().catch(() => false);
    if (!created) setSubmitting(null);
  }

  if (enabledMethods.length === 0) {
    return (
      <div className="rounded-arena-card border border-arena-border bg-arena-surface p-4 text-center text-arena-body text-arena-text-muted">
        {t("noMethods")}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0 overflow-hidden rounded-arena-card border border-arena-border bg-arena-surface">
      <div className="border-b border-arena-border px-4 py-3">
        <p className="text-arena-label font-bold uppercase tracking-widest text-arena-text-muted">
          {t("title")}
        </p>
      </div>

      {enabledMethods.map((method, idx) => {
        const meta = methodMeta[method];
        const Icon = meta.icon;
        const isOpen = expanded === method;
        const s = status[method];
        const isLast = idx === enabledMethods.length - 1;

        return (
          <div
            key={method}
            className={cn(!isLast && "border-b border-arena-border")}
          >
            <button
              type="button"
              onClick={() => setExpanded(isOpen ? null : method)}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-arena-surface-el"
            >
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-arena-control border"
                style={{
                  backgroundColor: `${meta.accent}18`,
                  borderColor: `${meta.accent}30`,
                  color: meta.accent,
                }}
              >
                <Icon size={17} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-arena-body font-bold text-arena-text">
                    {meta.label}
                  </span>
                  <StatusPill status={s} />
                </div>
                {!isOpen && (
                  <p className="text-arena-label text-arena-text-muted">
                    {meta.description}
                  </p>
                )}
              </div>
              <ChevronRight
                size={15}
                className={cn(
                  "shrink-0 text-arena-text-muted transition-transform",
                  isOpen && "rotate-90",
                )}
              />
            </button>

            {isOpen && (
              <div className="border-t border-arena-border bg-arena-bg-sec/40 px-4 pb-4 pt-3">
                {method === "stripe" && (
                  <StripeMethodCard
                    status={s}
                    amountCents={amountCents}
                    currency={currency}
                    busy={submitting === "stripe"}
                    locked={submitting !== null}
                    onPay={() => void submit("stripe", onStripeCheckout)}
                  />
                )}
                {method === "mbway" && (
                  <MbwayMethodCard
                    status={s}
                    config={config.mbway}
                    amountCents={amountCents}
                    currency={currency}
                    busy={submitting === "mbway"}
                    locked={submitting !== null}
                    onProofSubmit={() => void submit("mbway", onMbwayProof)}
                  />
                )}
                {method === "cash" && (
                  <CashMethodCard
                    status={s}
                    config={config.cash}
                    amountCents={amountCents}
                    currency={currency}
                    busy={submitting === "cash"}
                    locked={submitting !== null}
                    onConfirmIntent={() => void submit("cash", onCashIntent)}
                  />
                )}
                {method === "transfer" && (
                  <TransferMethodCard
                    status={s}
                    config={config.transfer}
                    amountCents={amountCents}
                    currency={currency}
                    busy={submitting === "transfer"}
                    locked={submitting !== null}
                    onProofSubmit={() =>
                      void submit("transfer", onTransferProof)
                    }
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
