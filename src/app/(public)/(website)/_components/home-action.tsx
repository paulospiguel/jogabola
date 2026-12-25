"use client";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { PLAN_LIMITS } from "@/constants/plans";
import { useAnalytics } from "@/providers/analytics";
import { useSiteEntry } from "./site-navigation";
export function HomeAction({
  location,
}: {
  location: "hero" | "impact" | "final_primary";
}) {
  const t = useTranslations();
  const { session, href, limited, destination } = useSiteEntry();
  const { logEvent } = useAnalytics();

  return (
    <Link
      className="game-action press"
      href={href}
      onClick={() =>
        logEvent("landing_cta_clicked", undefined, { location, destination })
      }
    >
      {limited
        ? t("touchline.list")
        : session?.user
          ? t("homeHero.goToArena")
          : t("header.launchJourney")}{" "}
      <ArrowUpRight size={19} aria-hidden />
    </Link>
  );
}
export function Limits() {
  const t = useTranslations("insideGame");
  return t("limits", {
    teams: PLAN_LIMITS.free.maxTeams,
    players: PLAN_LIMITS.free.maxPlayersPerTeam,
    events: PLAN_LIMITS.free.maxEventsPerMonth,
  });
}
