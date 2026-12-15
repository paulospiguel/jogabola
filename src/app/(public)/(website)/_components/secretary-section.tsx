"use client";

import {
  ArrowRight,
  Check,
  ChevronDown,
  ClipboardList,
  MessageCircleQuestion,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAnalytics } from "@/providers/analytics";

export function SecretarySection() {
  const t = useTranslations("homeSecretary");
  const { logEvent } = useAnalytics();
  return (
    <section
      id="secretario"
      aria-labelledby="secretary-title"
      className="border-y border-arena-border bg-[#eaf3eb] px-5 scroll-mt-24 py-10 text-arena-text sm:px-10 lg:px-16 lg:py-24"
    >
      <div className="mx-auto grid max-w-[1200px] items-center gap-5 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-arena-primary">
            <ClipboardList size={18} aria-hidden />
            {t("pilot")}
          </p>
          <h2
            id="secretary-title"
            className="max-w-lg font-sora text-3xl font-bold leading-tight tracking-tight text-balance sm:text-5xl"
          >
            {t("title")}
          </h2>
          <p className="mt-3 max-w-lg text-base leading-6 text-arena-text-sec sm:text-lg">
            {t("body")}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              href="/waitlist"
              onClick={() =>
                logEvent("landing_cta_clicked", undefined, {
                  location: "secretary_pilot",
                  destination: "waitlist",
                })
              }
              className="press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-arena-primary px-5 py-3 text-center font-semibold text-arena-on-primary hover:bg-[#09663e]"
            >
              {t("cta")}
              <ArrowRight size={17} className="shrink-0" aria-hidden />
            </Link>
            <Link
              href="/ia"
              className="press inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
            >
              {t("learn")}
            </Link>
          </div>
        </div>
        <div className="rounded-3xl border border-arena-border bg-white p-5 text-[#102e22] sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-sora text-xl font-bold">{t("match")}</h3>
            <span className="text-sm text-[#496456]">{t("example")}</span>
          </div>
          <div className="my-3 flex flex-wrap gap-x-5 gap-y-2 border-y border-[#dce6e0] py-3">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#09663e]">
              <Check size={18} aria-hidden />
              {t("confirmed", { count: 12 })}
            </span>
            <span>{t("waiting", { count: 2 })}</span>
          </div>
          <div className="flex items-start gap-3">
            <MessageCircleQuestion
              aria-hidden
              size={21}
              className="mt-1 shrink-0 text-[#865300]"
            />
            <div>
              <p className="font-semibold">{t("reply")}</p>
              <p className="mt-1 leading-6 text-[#496456]">{t("pending")}</p>
            </div>
          </div>
          <details className="group mt-5 border-t border-[#dce6e0] pt-2">
            <summary className="press flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 font-semibold text-[#09663e] [&::-webkit-details-marker]:hidden">
              {t("review")}
              <ChevronDown
                aria-hidden
                className="size-5 shrink-0 group-open:rotate-180 motion-safe:transition-transform"
              />
            </summary>
            <p className="rounded-xl bg-[#e6f1e9] p-4 leading-6">
              {t("draft")}
            </p>
            <p className="mt-3 text-sm text-[#496456]">{t("notice")}</p>
          </details>
        </div>
      </div>
    </section>
  );
}
