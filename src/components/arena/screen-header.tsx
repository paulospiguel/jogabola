import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { MouseEventHandler, ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

type HeaderBackAction =
  | {
      label: string;
      href: string;
      onNavigate?: MouseEventHandler<HTMLAnchorElement>;
    }
  | {
      label: string;
      href?: undefined;
      onClick: () => void;
      disabled?: boolean;
    };

interface ScreenHeaderProps {
  title: string;
  back?: HeaderBackAction;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  headingRef?: Ref<HTMLHeadingElement>;
}

export const SCREEN_HEADER_ACTION =
  "press inline-flex min-h-11 max-w-full items-center justify-center gap-1.5 rounded-arena-control border border-arena-border bg-arena-surface px-3 text-arena-body font-bold text-arena-text transition-colors hover:border-arena-primary hover:text-arena-primary disabled:opacity-60";

export const SCREEN_HEADER_ICON_ACTION =
  "press inline-flex size-11 shrink-0 items-center justify-center rounded-arena-control border border-arena-border bg-arena-surface text-arena-text transition-colors hover:border-arena-primary hover:text-arena-primary disabled:opacity-60";

export const SCREEN_HEADER_PRIMARY_ACTION =
  "press inline-flex min-h-11 max-w-full items-center justify-center gap-1.5 rounded-arena-control bg-arena-primary px-3 text-arena-body font-bold text-arena-on-primary transition-colors hover:bg-arena-primary/90 disabled:opacity-60";

export function ScreenHeader({
  title,
  back,
  eyebrow,
  description,
  actions,
  className,
  headingRef,
}: ScreenHeaderProps) {
  const backIcon = <ChevronLeft size={20} strokeWidth={2.2} aria-hidden />;
  return (
    <header
      className={cn("flex min-w-0 flex-wrap items-center gap-3", className)}
    >
      <div className="flex min-w-0 grow basis-28 items-center gap-2.5">
        {back &&
          (back.href !== undefined ? (
            <Link
              href={back.href}
              onClick={back.onNavigate}
              aria-label={back.label}
              title={back.label}
              className={SCREEN_HEADER_ICON_ACTION}
            >
              {backIcon}
            </Link>
          ) : (
            <button
              type="button"
              disabled={back.disabled}
              onClick={back.onClick}
              aria-label={back.label}
              title={back.label}
              className={SCREEN_HEADER_ICON_ACTION}
            >
              {backIcon}
            </button>
          ))}
        <div className="min-w-0 flex-1">
          {eyebrow && (
            <div className="jb-kicker mb-1 flex flex-wrap items-center gap-2">
              {eyebrow}
            </div>
          )}
          <h1
            className="jb-title wrap-anywhere"
            ref={headingRef}
            tabIndex={headingRef ? -1 : undefined}
          >
            {title}
          </h1>
          {description && (
            <p className="mt-1 wrap-anywhere text-arena-meta text-arena-text-sec">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}
