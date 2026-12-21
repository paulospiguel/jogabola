"use client";

import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { PaymentMethodIcon } from "@/components/arena/payment-method-icon";
import { cn } from "@/lib/utils";

export type PaymentMethodType = "stripe" | "mbway" | "cash" | "transfer";

export interface PaymentMethodConfig {
  type: PaymentMethodType;
  enabled: boolean;
  summary?: string;
}

interface PaymentMethodListProps {
  methods: PaymentMethodConfig[];
  onMethodClick: (type: PaymentMethodType) => void;
  onToggle: (type: PaymentMethodType, enabled: boolean) => void;
}

const METHOD_META: Record<
  PaymentMethodType,
  {
    labelKey: string;
    descKey: string;
  }
> = {
  stripe: {
    labelKey: "stripe.title",
    descKey: "stripe.description",
  },
  mbway: {
    labelKey: "mbway.title",
    descKey: "mbway.description",
  },
  cash: {
    labelKey: "cash.title",
    descKey: "cash.description",
  },
  transfer: {
    labelKey: "transfer.title",
    descKey: "transfer.description",
  },
};

export function PaymentMethodList({
  methods,
  onMethodClick,
  onToggle,
}: PaymentMethodListProps) {
  const t = useTranslations("arenaPayments.settings");

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-arena-text-muted">
        {t("methods")}
      </p>

      {methods.map(m => {
        const mData = METHOD_META[m.type];

        return (
          <div
            key={m.type}
            className={cn(
              "flex items-center gap-3 rounded-2xl border p-3.5 transition-all",
              m.enabled
                ? "border-arena-primary/35 bg-arena-primary/[0.04]"
                : "border-arena-border bg-arena-surface",
            )}
          >
            <PaymentMethodIcon method={m.type} />

            {/* Info — click to open detail */}
            <button
              type="button"
              className="flex min-w-0 flex-1 flex-col text-left"
              onClick={() => onMethodClick(m.type)}
            >
              <p className="text-[13px] font-bold text-arena-text">
                {t(mData.labelKey)}
              </p>
              <p className="truncate text-[11px] text-arena-text-muted">
                {m.enabled && m.summary ? m.summary : t(mData.descKey)}
              </p>
            </button>

            {/* Configure chevron */}
            {m.enabled && (
              <button
                type="button"
                onClick={() => onMethodClick(m.type)}
                aria-label={t(mData.labelKey)}
                className="flex size-7 shrink-0 items-center justify-center rounded-lg text-arena-text-muted transition-colors hover:text-arena-text"
              >
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            )}

            {/* Toggle */}
            <button
              type="button"
              onClick={() => onToggle(m.type, !m.enabled)}
              className={cn(
                "relative ml-1 h-5 w-9 shrink-0 rounded-full transition-colors duration-200",
                m.enabled ? "bg-arena-primary" : "bg-arena-border",
              )}
              aria-label={m.enabled ? t("inactive") : t("active")}
            >
              <div
                className={cn(
                  "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all duration-200",
                  m.enabled ? "left-[18px]" : "left-0.5",
                )}
              />
            </button>
          </div>
        );
      })}
    </div>
  );
}
