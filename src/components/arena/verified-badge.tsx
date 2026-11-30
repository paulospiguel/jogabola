"use client";

import { BadgeCheck, Hourglass } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Selo de atleta verificado (conta com email confirmado).
 *
 * Um único componente para todas as telas. Cor semântica `info` (identidade /
 * informação), nunca `primary` (reservado a ação e item ativo) nem `success`
 * (reservado a presença confirmada e pago, que aparecem na mesma linha).
 *
 * Tamanhos, escolhidos pelo texto ao lado:
 * - `xs`: nomes até 13px (listas densas, participantes, cobranças)
 * - `sm`: nomes de 14 a 16px (plantel, linhas de atleta)
 * - `md`: títulos de 18px ou mais (ficha do atleta, detalhe de cobrança)
 */
export type VerifiedBadgeSize = "xs" | "sm" | "md";

const ICON_SIZE: Record<VerifiedBadgeSize, number> = {
  xs: 14,
  sm: 16,
  md: 20,
};

const PILL_STYLE: Record<VerifiedBadgeSize, string> = {
  xs: "h-5 gap-1 px-1.5 text-[10px]",
  sm: "h-6 gap-1 px-2 text-[11px]",
  md: "h-7 gap-1.5 px-2.5 text-xs",
};

const PILL_ICON_SIZE: Record<VerifiedBadgeSize, number> = {
  xs: 14,
  sm: 14,
  md: 16,
};

const ICON_STROKE = 1.7;

const ROSETTE_PATH =
  "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z";

interface VerifiedBadgeProps {
  verified?: boolean | null;
  size?: VerifiedBadgeSize;
  /** Mostra o texto "Verificado" numa etiqueta. Sem isto, só o ícone. */
  showLabel?: boolean;
  className?: string;
}

export function VerifiedBadge({
  verified,
  size = "sm",
  showLabel = false,
  className,
}: VerifiedBadgeProps) {
  const t = useTranslations("common");

  if (!verified) return null;

  if (showLabel) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-arena-info/30 bg-arena-info/10 font-bold leading-none tracking-wide text-arena-info",
          PILL_STYLE[size],
          className,
        )}
      >
        <BadgeCheck
          size={PILL_ICON_SIZE[size]}
          strokeWidth={ICON_STROKE}
          aria-hidden="true"
        />
        {t("verified")}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={t("verified")}
      title={t("verified")}
      className={cn(
        "inline-flex shrink-0 items-center justify-center text-arena-info",
        className,
      )}
    >
      <BadgeCheck
        size={ICON_SIZE[size]}
        strokeWidth={ICON_STROKE}
        aria-hidden="true"
      />
    </span>
  );
}

/**
 * Selo flutuante no canto superior direito de um avatar: roseta cheia com
 * check, contorno na cor do fundo para destacar da foto. O diâmetro é cerca de
 * um terço do avatar (mínimo 14px) e sobrepõe ligeiramente a borda.
 */
export function VerifiedAvatarMark({
  avatarSize,
  className,
}: {
  avatarSize: number;
  className?: string;
}) {
  const t = useTranslations("common");
  const px = Math.max(14, Math.round(avatarSize * 0.36));
  const offset = -Math.round(px * 0.18);

  return (
    <span
      role="img"
      aria-label={t("verified")}
      title={t("verified")}
      className={cn("pointer-events-none absolute", className)}
      style={{ top: offset, right: offset, width: px, height: px }}
    >
      <svg
        viewBox="0 0 24 24"
        width={px}
        height={px}
        aria-hidden="true"
        className="overflow-visible"
      >
        <path
          d={ROSETTE_PATH}
          className="fill-arena-bg stroke-arena-bg"
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <path
          d={ROSETTE_PATH}
          className="fill-arena-info stroke-arena-info"
          strokeWidth={1}
          strokeLinejoin="round"
        />
        <path
          d="m8.5 12.2 2.4 2.4 4.6-4.9"
          fill="none"
          className="stroke-arena-bg"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

interface PendingVerificationBadgeProps {
  label: string;
  size?: Exclude<VerifiedBadgeSize, "xs">;
  className?: string;
}

/** Estado oposto ao selo: conta ainda por validar. `warning` = pendente. */
export function PendingVerificationBadge({
  label,
  size = "sm",
  className,
}: PendingVerificationBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-arena-warning/30 bg-arena-warning/10 font-bold leading-none tracking-wide text-arena-warning",
        PILL_STYLE[size],
        className,
      )}
    >
      <Hourglass
        size={PILL_ICON_SIZE[size]}
        strokeWidth={ICON_STROKE}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
