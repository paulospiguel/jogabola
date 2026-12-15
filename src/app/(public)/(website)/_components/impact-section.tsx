"use client";

import {
  ArrowRight,
  Building2,
  CheckCircle2,
  UserRound,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { SectionHeading, SectionShell } from "./section-shell";

type AudienceKey = "captain" | "coach" | "club";

interface AudienceContent {
  label: string;
  title: string;
  description: string;
  benefits: string[];
}

const AUDIENCES = [
  { key: "captain", icon: UserRound },
  { key: "coach", icon: Users },
  { key: "club", icon: Building2 },
] as const;

export function ImpactSection() {
  const t = useTranslations("homeAudience");
  const plans = useTranslations("homePlans");
  const { data: session } = useSession();
  const [audience, setAudience] = useState<AudienceKey>("captain");
  const active = t.raw(`audiences.${audience}`) as AudienceContent;

  return (
    <SectionShell
      id="impacto"
      label={t("kicker")}
      className="border-t-0 bg-[#f5f8f5] px-5 py-10 lg:py-20 text-[#102e22] sm:px-8 md:px-10 lg:px-16 [&>div]:max-w-[1200px]"
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_0.7fr] lg:items-end">
        <SectionHeading className="text-[#102e22]">
          {t("titlePrefix")}{" "}
          <span className="text-[#087a48]">{t("titleAccent")}</span>
        </SectionHeading>
        <p className="max-w-xl text-base leading-7 text-[#456253]">
          {t("subtitle")}
        </p>
      </div>

      <div className="relative mt-5 h-44 sm:h-auto overflow-hidden rounded-[22px] sm:aspect-[21/7]">
        <Image
          src="/images/website/jb-chegada.webp"
          alt={t("photoAlt")}
          fill
          sizes="(min-width: 1200px) 1200px, 100vw"
          className="object-cover object-[50%_60%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-r from-[#102e22]/80 via-[#102e22]/35 to-transparent"
        />
        <p className="absolute bottom-5 inset-x-5 max-w-sm font-sora text-xl leading-tight font-bold text-white sm:bottom-7 sm:left-7 sm:text-3xl">
          {t("photoCaption")}
        </p>
      </div>

      <fieldset
        className="mt-5 flex flex-wrap gap-2"
        aria-label={t("selectorAriaLabel")}
      >
        {AUDIENCES.map(({ key, icon: Icon }) => {
          const selected = audience === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selected}
              onClick={() => setAudience(key)}
              className={cn(
                "press inline-flex min-h-11 items-center gap-2 rounded-full border px-2 sm:px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087a48]",
                selected
                  ? "border-[#087a48] bg-[#087a48] text-white"
                  : "border-[#d8e4da] bg-white/70 text-[#456253] hover:border-[#087a48] hover:text-[#102e22]",
              )}
            >
              <Icon aria-hidden="true" className="hidden size-4 sm:block" />
              {t(`tabs.${key}`)}
            </button>
          );
        })}
      </fieldset>

      <div className="mt-4 grid gap-5 rounded-[22px] border border-[#d8e4da] bg-white p-5 sm:p-7 md:grid-cols-[0.7fr_1.3fr] md:items-center">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-[#087a48] uppercase">
            {active.label}
          </p>
          <h3 className="mt-2 font-sora text-2xl leading-tight font-bold text-[#102e22]">
            {active.title}
          </h3>
          <p className="mt-2 text-base leading-6 text-[#456253]">
            {active.description}
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {active.benefits.map(benefit => (
            <div
              key={benefit}
              className="flex items-start gap-2.5 rounded-xl bg-[#f2f7f2] p-3 text-sm leading-5 text-[#244b37]"
            >
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-[#087a48]"
              />
              <span>{benefit}</span>
            </div>
          ))}
        </div>
      </div>

      <Link
        href={
          audience === "club"
            ? "/contact?plan=champion"
            : session?.user
              ? "/arena"
              : "/auth"
        }
        className="press mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#087a48] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087a48]"
      >
        {audience === "club"
          ? plans("club.cta")
          : session?.user
            ? plans("arena")
            : t("startCta")}{" "}
        <ArrowRight aria-hidden="true" className="hidden size-4 sm:block" />
      </Link>
    </SectionShell>
  );
}
