"use client";

import { ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { useAnalytics } from "@/providers/analytics";
export function FinalCtaSection() {
  const t = useTranslations("homeClosing");
  const { data: session } = useSession();
  const { logEvent } = useAnalytics();

  return (
    <section className="relative overflow-hidden border-t border-arena-border bg-arena-bg px-5 py-12 md:px-10 lg:px-16 lg:py-20">
      <div className="relative mx-auto max-w-[1200px] text-center">
        <h2 className="mx-auto max-w-4xl font-sora text-3xl leading-[1.08] font-extrabold tracking-tight text-arena-text sm:text-6xl lg:text-[64px]">
          {t("headline")}{" "}
          <span className="text-arena-primary">{t("headlineAccent")}</span>
        </h2>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-arena-text-sec md:text-lg">
          {t("subtitle")}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
          <Button
            asChild
            className="press h-13 rounded-full bg-arena-primary px-7 text-sm font-extrabold text-arena-on-primary hover:bg-arena-primary/90"
          >
            <Link
              href={session?.user ? "/arena" : "/auth"}
              onClick={() =>
                logEvent("landing_cta_clicked", undefined, {
                  destination: session?.user ? "arena" : "auth",
                  location: "final_primary",
                })
              }
            >
              {session?.user ? t("goToArena") : t("startFreeCta")}
              <ArrowRight className="ml-2 size-4" />
            </Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            className="press h-13 rounded-full border border-arena-border bg-arena-surface px-4 text-sm font-bold text-arena-text hover:bg-arena-border hover:text-arena-text"
          >
            <Link href="/contact?plan=champion">
              <MessageCircle className="mr-2 size-4" />
              {t("championCta")}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
