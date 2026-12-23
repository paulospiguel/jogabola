import { cn } from "@/lib/utils";

export type PaymentMethodIconKind =
  | "mbway"
  | "transfer"
  | "cash"
  | "stripe"
  | "usdc";

interface PaymentMethodIconProps {
  method: PaymentMethodIconKind;
  size?: number;
  className?: string;
}

function PaymentMethodGlyph({
  method,
  size,
}: {
  method: PaymentMethodIconKind;
  size: number;
}) {
  switch (method) {
    case "mbway":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Sleek phone frame with instant contactless wave & send arrow */}
          <rect x="4.5" y="3" width="11" height="18" rx="2.5" />
          <path d="M8.5 17.5h3" />
          <path d="M8.2 12.2 10 10.4l1.8 1.8" />
          <path d="M10 14.5v-4.1" />
          <path d="M17.5 7.5a3.5 3.5 0 0 1 0 5" />
          <path d="M19.8 5.5a6.3 6.3 0 0 1 0 9" />
        </svg>
      );

    case "transfer":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Bank roof + pillars above bidirectional SEPA/IBAN transfer arrows */}
          <path d="M3.5 8.5 12 4l8.5 4.5" />
          <path d="M5.5 8.5v4" />
          <path d="M12 8.5v4" />
          <path d="M18.5 8.5v4" />
          <path d="M4.5 16h12" />
          <path d="m14 13.8 2.5 2.2-2.5 2.2" />
          <path d="M19.5 20h-12" />
          <path d="m10 17.8-2.5 2.2 2.5 2.2" />
        </svg>
      );

    case "cash":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Layered euro banknote with central € mark */}
          <rect x="3" y="6" width="18" height="12" rx="2.5" />
          <path d="M6.5 6V4.8A1.8 1.8 0 0 1 8.3 3h10.9A1.8 1.8 0 0 1 21 4.8V14" />
          <path d="M13.8 9.6a2.8 2.8 0 1 0 0 4.8" />
          <path d="M9.4 11.2h3.4" />
          <path d="M9.4 12.8h3.4" />
          <circle cx="6.2" cy="12" r="0.6" fill="currentColor" stroke="none" />
          <circle cx="17.8" cy="12" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      );

    case "stripe":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Card with diagonal stripe accent & EMV chip */}
          <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
          <path d="M2.5 9.5h19" />
          <rect x="5.5" y="12.5" width="4" height="3" rx="0.6" />
          <path d="M13.5 15.5 17 12" />
          <path d="M16.5 15.5 18.8 13.2" />
        </svg>
      );

    case "usdc":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Digital dollar / USDC orbital bracket arcs + geometric $ */}
          <path d="M8.2 4.2a8.5 8.5 0 0 0 0 15.6" />
          <path d="M15.8 4.2a8.5 8.5 0 0 1 0 15.6" />
          <path d="M12 6.5v11" />
          <path d="M14.4 9.3c0-1.1-1-1.9-2.4-1.9s-2.4.8-2.4 1.9c0 1.2 1.1 1.6 2.4 2 1.3.4 2.4.8 2.4 2.1 0 1.1-1 1.9-2.4 1.9s-2.4-.8-2.4-1.9" />
        </svg>
      );
  }
}

/**
 * Unified custom SVG badge for every payment method.
 * Uses the same Arena background, border, and stroke color across all methods
 * in both light and dark themes.
 */
export function PaymentMethodIcon({
  method,
  size = 19,
  className,
}: PaymentMethodIconProps) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-arena-control border border-arena-primary/20 bg-arena-primary/10 text-arena-primary",
        className,
      )}
    >
      <PaymentMethodGlyph method={method} size={size} />
    </span>
  );
}
