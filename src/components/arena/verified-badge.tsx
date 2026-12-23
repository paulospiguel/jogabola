"use client";

import { Hourglass, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Selo de atleta verificado (conta com email confirmado).
 *
 * Um único componente para todas as telas. Cor semântica `verified` (verde, só para este selo) (identidade /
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
  xs: "h-5 gap-1 px-1.5 text-arena-label",
  sm: "h-6 gap-1 px-2 text-arena-label",
  md: "h-7 gap-1.5 px-2.5 text-arena-meta",
};

const PILL_ICON_SIZE: Record<VerifiedBadgeSize, number> = {
  xs: 14,
  sm: 14,
  md: 16,
};

const ICON_STROKE = 1.7;

/** Escudo com pessoa (traço Lucide, SVG próprio porque não existe equivalente). */
function VerifiedIcon({
  size,
  strokeWidth = ICON_STROKE,
}: {
  size: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      style={{ width: size, height: size, minWidth: 0, minHeight: 0 }}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <circle cx="12" cy="10" r="2" />
      <path d="M8.5 16.2a3.6 3.6 0 0 1 7 0" />
    </svg>
  );
}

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
          "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-arena-verified/30 bg-arena-verified/10 font-bold leading-none tracking-wide text-arena-verified",
          PILL_STYLE[size],
          className,
        )}
      >
        <VerifiedIcon size={PILL_ICON_SIZE[size]} />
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
        "inline-flex shrink-0 items-center justify-center text-arena-verified",
        className,
      )}
    >
      <VerifiedIcon size={ICON_SIZE[size]} />
    </span>
  );
}

/**
 * Selo flutuante no canto superior direito de um avatar: escudo com pessoa
 * sobre um círculo verde, com contorno na cor do fundo. O lado é
 * cerca de um terço do avatar (mínimo 16px) e sobrepõe ligeiramente a borda.
 */
export function VerifiedAvatarMark({
  avatarSize,
  className,
}: {
  avatarSize: number;
  className?: string;
}) {
  const t = useTranslations("common");
  const px = Math.max(16, Math.round(avatarSize * 0.36));
  const offset = -Math.round(px * 0.18);

  return (
    <span
      role="img"
      aria-label={t("verified")}
      title={t("verified")}
      className={cn(
        "pointer-events-none absolute flex items-center justify-center rounded-full bg-arena-verified text-arena-bg ring-2 ring-arena-bg",
        className,
      )}
      style={{ top: offset, right: offset, width: px, height: px }}
    >
      <VerifiedIcon size={Math.round(px * 0.68)} strokeWidth={2} />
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
        style={{ minWidth: 0, minHeight: 0 }}
      />
      {label}
    </span>
  );
}

interface StaffBadgeProps {
  label: string;
  /** Texto para leitores de ecrã que identifica o tipo de selo. */
  srLabel?: string;
  size?: Exclude<VerifiedBadgeSize, "xs">;
  className?: string;
}

/**
 * Etiqueta única da comissão técnica (treinador, dono, etc.). Mesma forma e
 * dimensões do selo "Verificado"; o dono muda só o texto, não a cor nem o ícone.
 */
export function StaffBadge({
  label,
  srLabel,
  size = "sm",
  className,
}: StaffBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-arena-info/30 bg-arena-info/10 font-bold leading-none tracking-wide text-arena-info",
        PILL_STYLE[size],
        className,
      )}
    >
      <ShieldCheck
        size={PILL_ICON_SIZE[size]}
        strokeWidth={ICON_STROKE}
        aria-hidden="true"
        style={{ minWidth: 0, minHeight: 0 }}
      />
      {srLabel && <span className="sr-only">{srLabel}: </span>}
      {label}
    </span>
  );
}
