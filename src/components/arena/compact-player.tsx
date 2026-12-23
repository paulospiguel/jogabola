"use client";

import { Check, Shirt } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { JbAvatar } from "./avatar";

interface CompactPlayerProps {
  href?: string | null;
  name: string;
  image?: string | null;
  number?: number | null;
  position?: string | null;
  rating?: number | null;
  confirmed?: boolean;
  verified?: boolean | null;
  highlight?: boolean;
  children?: ReactNode;
}

export function CompactPlayer({
  href,
  name,
  image,
  number,
  position,
  rating,
  confirmed,
  verified,
  highlight,
  children,
}: CompactPlayerProps) {
  const squad = useTranslations("arenaSquad");
  const common = useTranslations("common");
  const badges = useTranslations("arenaBadges");
  const card = useTranslations("clubCard");
  const label =
    position && common.has(`positions.${position}`)
      ? common(`positions.${position}`)
      : position;
  return (
    <div
      className={cn(
        "@container w-full min-w-0 overflow-hidden rounded-2xl border-2 bg-arena-night text-white",
        highlight ? "border-amber-400" : "border-[#c6ff00]",
      )}
    >
      <div className="relative flex items-center gap-[min(5cqw,1.25rem)] p-[min(2cqw,.5rem)] pr-[min(4cqw,1rem)] font-display font-bold uppercase leading-tight">
        {href && (
          <Link
            href={href}
            aria-label={`${squad("card.viewProfile")}: ${name}`}
            className="press absolute inset-0 z-10 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
          />
        )}
        <JbAvatar
          name={name}
          image={image}
          verified={verified}
          size={68}
          fallbackStyle="neutral"
          className="size-[min(26cqw,7rem)]! rounded-xl bg-green-600 [&_img]:object-top [&_span]:rounded-xl"
        />
        <div className="min-w-0 flex-1">
          <p className="wrap-anywhere text-[clamp(1.125rem,7.5cqw,2rem)]">
            {name}
          </p>
          {(number != null || label) && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[clamp(1rem,6cqw,1.625rem)] text-slate-200">
              {number != null && (
                <span className="inline-flex items-center gap-1">
                  <Shirt aria-hidden size="1em" />
                  {number}
                </span>
              )}
              {label && (
                <span
                  className={cn(
                    "wrap-anywhere",
                    number != null && "border-l border-white/60 pl-2",
                  )}
                >
                  {label}
                </span>
              )}
            </div>
          )}
          {confirmed && (
            <span className="mt-2 inline-flex max-w-full items-center gap-1 rounded-lg bg-green-700 px-[3cqw] py-1 text-[clamp(.875rem,6cqw,1.625rem)]">
              <Check aria-hidden size="1em" strokeWidth={3} />
              {badges("confirmed")}
            </span>
          )}
        </div>
        {rating != null && (
          <span
            title={card("overall")}
            className="shrink-0 rounded-lg bg-[#c6ff00] px-[3cqw] py-1 text-[clamp(1.375rem,9cqw,2.5rem)] italic tabular-nums text-arena-night"
          >
            <span className="sr-only">{card("overall")} </span>
            {rating}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
