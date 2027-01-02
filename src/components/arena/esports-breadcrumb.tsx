"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}

interface EsportsBreadcrumbProps {
  segments: BreadcrumbSegment[];
  backHref?: string;
  right?: React.ReactNode;
  className?: string;
}

export function EsportsBreadcrumb({
  segments,
  backHref,
  right,
  className,
}: EsportsBreadcrumbProps) {
  const router = useRouter();
  const tCommon = useTranslations("common");

  return (
    <div
      className={cn("flex items-center justify-between gap-3 py-3", className)}
    >
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-1 overflow-x-auto scrollbar-none"
      >
        {backHref ? (
          <Link
            href={backHref}
            aria-label={tCommon("back")}
            className="press flex size-8 shrink-0 items-center justify-center rounded-arena-badge bg-arena-primary text-arena-bg shadow-[0_0_16px_color-mix(in_srgb,var(--color-arena-primary)_28%,transparent)] transition-colors hover:bg-arena-primary/90"
          >
            <ChevronLeft size={16} strokeWidth={2.8} />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => router.back()}
            aria-label={tCommon("back")}
            className="press flex size-8 shrink-0 items-center justify-center rounded-arena-badge bg-arena-primary text-arena-bg shadow-[0_0_16px_color-mix(in_srgb,var(--color-arena-primary)_28%,transparent)] transition-colors hover:bg-arena-primary/90"
          >
            <ChevronLeft size={16} strokeWidth={2.8} />
          </button>
        )}

        <ol className="flex min-w-0 items-center gap-0.5 pl-1">
          {segments.map((seg, idx) => {
            const isLast = idx === segments.length - 1;
            const pillClass = cn(
              "jb-crumb-clip jb-font-esports inline-flex h-8 max-w-[180px] items-center px-4 text-arena-meta font-bold tracking-wide transition-colors",
              isLast
                ? "bg-arena-surface-el text-arena-text"
                : "bg-arena-surface/75 text-arena-text-muted hover:bg-arena-surface-el/80 hover:text-arena-text-sec",
            );

            return (
              <li key={`${seg.label}-${idx}`} className="min-w-0 shrink-0">
                {seg.href && !isLast ? (
                  <Link href={seg.href} className={pillClass}>
                    <span className="truncate">{seg.label}</span>
                  </Link>
                ) : (
                  <span
                    className={pillClass}
                    aria-current={isLast ? "page" : undefined}
                  >
                    <span className="truncate">{seg.label}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
