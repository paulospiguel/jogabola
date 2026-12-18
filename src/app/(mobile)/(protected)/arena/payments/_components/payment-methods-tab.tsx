import { ChevronRight, Settings2 } from "lucide-react";
import { PaymentMethodIcon } from "@/components/arena/payment-method-icon";
import type { useTeamPaymentSettings } from "@/hooks/use-team-payment-settings";

type TranslationFn = (key: string) => string;
type TeamPaymentSettings = ReturnType<
  typeof useTeamPaymentSettings
>["settings"];

interface PaymentMethodsTabProps {
  onConfigure: () => void;
  settings: TeamPaymentSettings;
  t: TranslationFn;
}

function MethodStatusPill({
  active,
  t,
}: {
  active: boolean;
  t: TranslationFn;
}) {
  return active ? (
    <span className="rounded-full border border-arena-success/35 bg-arena-success/15 px-2 py-0.5 text-[10px] font-bold text-arena-success">
      {t("statusActive")}
    </span>
  ) : (
    <span className="rounded-full border border-arena-border bg-arena-surface-el px-2 py-0.5 text-[10px] font-bold text-arena-text-muted">
      {t("statusInactive")}
    </span>
  );
}

export function PaymentMethodsTab({
  onConfigure,
  settings,
  t,
}: PaymentMethodsTabProps) {
  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-widest text-arena-text-muted">
          {t("methodsTitle")}
        </span>
        <button
          type="button"
          onClick={onConfigure}
          className="press inline-flex min-h-9 items-center gap-1.5 rounded-full border border-arena-border bg-arena-surface px-3 text-xs font-bold text-arena-text-sec transition-colors hover:border-arena-primary/40 hover:text-arena-primary"
        >
          <Settings2 size={13} aria-hidden="true" />
          <span>{t("configureBtn")}</span>
        </button>
      </div>

      <div className="grid gap-3">
        <div className="flex items-center gap-3 rounded-2xl border border-arena-border bg-arena-surface p-3.5">
          <PaymentMethodIcon method="mbway" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-arena-text">
                {t("methods.mbway")}
              </span>
              <MethodStatusPill
                active={Boolean(settings?.mbwayEnabled)}
                t={t}
              />
            </div>
            <p className="mt-0.5 truncate text-xs text-arena-text-muted">
              {settings?.mbwayEnabled
                ? settings.mbwayPhone
                : t("statusDisabled")}
            </p>
          </div>
          <ChevronRight
            size={15}
            className="shrink-0 text-arena-text-muted"
            aria-hidden="true"
          />
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-arena-border bg-arena-surface p-3.5">
          <PaymentMethodIcon method="transfer" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-arena-text">
                {t("methods.transfer")}
              </span>
              <MethodStatusPill
                active={Boolean(settings?.transferEnabled)}
                t={t}
              />
            </div>
            <p className="mt-0.5 truncate font-mono text-xs text-arena-text-muted">
              {settings?.transferEnabled
                ? settings.transferIban
                : t("statusDisabled")}
            </p>
          </div>
          <ChevronRight
            size={15}
            className="shrink-0 text-arena-text-muted"
            aria-hidden="true"
          />
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-arena-border bg-arena-surface p-3.5">
          <PaymentMethodIcon method="cash" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-arena-text">
                {t("methods.cash")}
              </span>
              <span className="rounded-full border border-arena-success/35 bg-arena-success/15 px-2 py-0.5 text-[10px] font-bold text-arena-success">
                {t("statusActive")}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-arena-text-muted">
              {t("methods.cashSub")}
            </p>
          </div>
          <ChevronRight
            size={15}
            className="shrink-0 text-arena-text-muted"
            aria-hidden="true"
          />
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-arena-border/60 bg-arena-surface/50 p-3.5 opacity-65">
          <PaymentMethodIcon method="stripe" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-arena-text/80">
                Stripe
              </span>
              <span className="rounded-full bg-arena-surface-el px-2 py-0.5 text-[10px] font-bold text-arena-text-muted">
                {t("statusSoon")}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-arena-text-muted">
              {t("stripeSoon")}
            </p>
          </div>
          <ChevronRight
            size={15}
            className="shrink-0 text-arena-text-muted/50"
            aria-hidden="true"
          />
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-arena-border/60 bg-arena-surface/50 p-3.5 opacity-65">
          <PaymentMethodIcon method="usdc" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-arena-text/80">USDC</span>
              <span className="rounded-full bg-arena-surface-el px-2 py-0.5 text-[10px] font-bold text-arena-text-muted">
                {t("statusSoon")}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-arena-text-muted">
              {t("usdcSoon")}
            </p>
          </div>
          <ChevronRight
            size={15}
            className="shrink-0 text-arena-text-muted/50"
            aria-hidden="true"
          />
        </div>
      </div>
    </>
  );
}
