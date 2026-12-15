"use client";

import { ArrowRight } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { DemoModal } from "@/components/demo/demo-modal";
import { Button } from "@/components/ui/button";
import { PLAN_LIMITS } from "@/constants/plans";
import { useSession } from "@/lib/auth-client";
import { useAnalytics } from "@/providers/analytics";

const TacticalPitchCanvas = dynamic(
  () =>
    import("./three/tactical-pitch-canvas").then(
      mod => mod.TacticalPitchCanvas,
    ),
  { ssr: false },
);

export function HeroSection() {
  const t = useTranslations("homeHero");
  const { data: session } = useSession();
  const { logEvent } = useAnalytics();
  const [isDesktop, setIsDesktop] = useState(false);
  const destination = session?.user ? "/arena" : "/auth";

  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
    );
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <section className="relative isolate overflow-hidden bg-arena-bg px-5 pt-24 pb-9 text-arena-text md:px-10 md:pt-28 lg:px-16 lg:pt-32 lg:pb-20">
      {isDesktop && (
        <TacticalPitchCanvas className="pointer-events-none absolute inset-0 opacity-[0.07]" />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-r from-arena-bg via-arena-bg/90 to-transparent"
      />
      <div className="relative mx-auto grid min-h-[420px] max-w-[1200px] items-center gap-8 lg:min-h-[470px] lg:grid-cols-[1fr_0.85fr]">
        <div className="relative z-10 max-w-[650px]">
          <p className="mb-4 text-xs font-bold tracking-[0.12em] text-arena-primary uppercase">
            {t("badge")}
          </p>
          <h1 className="max-w-[620px] font-sora text-[clamp(2rem,9vw,2.375rem)] leading-[1.04] font-extrabold tracking-tight sm:text-5xl lg:text-[60px]">
            {t("headlineLead")}{" "}
            <span className="block text-arena-primary">
              {t("headlineHighlight")}
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-6 text-arena-text-sec">
            {t("description")}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button
              asChild
              className="press h-12 rounded-full bg-arena-primary px-6 text-sm font-extrabold text-arena-on-primary hover:bg-arena-primary/90"
            >
              <Link
                href={destination}
                onClick={() =>
                  logEvent("landing_cta_clicked", undefined, {
                    destination: session?.user ? "arena" : "auth",
                    location: "hero",
                  })
                }
              >
                {session?.user ? t("goToArena") : t("primaryCta")}
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
            <DemoModal
              label={t("secondaryCta")}
              className="press inline-flex h-12 items-center rounded-full border border-[#758b80] bg-arena-surface px-5 text-sm font-bold text-arena-text hover:border-arena-primary/45"
            />
          </div>
          <p className="mt-4 text-sm font-medium text-arena-text-sec">
            {t("freeLimit", {
              teams: PLAN_LIMITS.free.maxTeams,
              athletes: PLAN_LIMITS.free.maxPlayersPerTeam,
              events: PLAN_LIMITS.free.maxEventsPerMonth,
            })}
          </p>
        </div>
        <div className="pointer-events-none relative hidden lg:block">
          <div className="relative ml-auto h-full min-h-[300px] w-full max-w-[490px] overflow-hidden lg:min-h-[400px] lg:rounded-2xl">
            <Image
              src="/images/website/jb-hero-capitao-homem-4x5.webp"
              alt={t("photoAlt")}
              fill
              priority
              sizes="(min-width: 1024px) 490px, 0px"
              className="object-cover object-[62%_center]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
