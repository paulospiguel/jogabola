"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAnalytics } from "@/providers/analytics";
import { useSiteEntry } from "./site-navigation";

export function HomeAction({
  location,
}: {
  location: "hero" | "final_primary";
}) {
  const label = useEntryLabel();
  const { href, destination } = useSiteEntry();
  const { logEvent } = useAnalytics();

  return (
    <Link
      className="btn lime press"
      href={href}
      onClick={() =>
        logEvent("landing_cta_clicked", undefined, { location, destination })
      }
    >
      {label}
      <ArrowRight className="i" aria-hidden />
    </Link>
  );
}

/** Names the main action for where it leads: waiting list, Arena or sign-up. */
export function useEntryLabel() {
  const t = useTranslations();
  const { limited, session } = useSiteEntry();
  if (limited) return t("touchline.list");
  return t(session?.user ? "homeHero.goToArena" : "homeHero.primaryCta");
}
